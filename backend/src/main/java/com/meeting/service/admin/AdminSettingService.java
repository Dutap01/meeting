package com.meeting.service.admin;

import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

import com.meeting.dto.internal.AdminCtx;
import com.meeting.dto.request.admin.setting.AdminSettingRequest;
import com.meeting.dto.response.admin.setting.AdminSettingDto;
import com.meeting.jooq.tables.records.FilterLogsRecord;
import com.meeting.jooq.tables.records.MembersRecord;
import com.meeting.jooq.tables.records.PacksRecord;
import com.meeting.jooq.tables.records.PurchasesRecord;
import com.meeting.repository.AdminRepository;
import com.meeting.repository.MemberRepository;
import com.meeting.repository.SafetyRepository;
import com.meeting.repository.WalletRepository;
import com.meeting.service.FilterService;
import com.meeting.service.SettingsService;
import com.meeting.service.rule.MessageFilter;
import com.meeting.utils.ApiError;
import com.meeting.utils.Audit;
import com.meeting.utils.DomainException;
import com.meeting.utils.PageResult;
import com.meeting.utils.Times;
import com.meeting.utils.Ids;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * 설정 — 요금(W-08 · 무료 개수 · 충전 상품 · 충전 기록) · 금지어(W-07 · 규칙 · 단어 · 막기/가리기 · 시험 · 기록) ·
 * 운영 설정(W-06 · 반경 · 나이 · 평가 기간 · 점수 차 단계) · 조치 기록. 저장하면 앱에 바로 반영된다.
 */
@Service
@RequiredArgsConstructor
public class AdminSettingService {

    private final WalletRepository walletRepository;
    private final SafetyRepository safetyRepository;
    private final MemberRepository memberRepository;
    private final AdminRepository adminRepository;
    private final SettingsService settings;
    private final FilterService filterService;

    /* ---------- 요금 ---------- */

    public AdminSettingDto.Pricing pricing() {
        Map<String, Integer> free = new LinkedHashMap<>();
        free.put("likes", settings.freeLikes());
        free.put("random", settings.freeRandom());
        return new AdminSettingDto.Pricing(free, walletRepository.packs().stream()
                .map(p -> new AdminSettingDto.Pack(p.getPacksId(), p.getKind(), p.getAmount(), p.getPrice(), p.getTag(), Boolean.TRUE.equals(p.getIsOn())))
                .toList());
    }

    @Transactional
    public AdminSettingDto.Pricing savePricing(AdminSettingRequest.Pricing req, AdminCtx ctx) {
        long distinct = req.packs().stream().map(AdminSettingRequest.Pack::id).distinct().count();
        if (distinct != req.packs().size()) {
            throw new DomainException(ApiError.BAD_REQUEST, "상품 id 가 겹쳐요", null);
        }
        settings.save(Map.of("free.likes", String.valueOf(req.free().likes()), "free.random", String.valueOf(req.free().random())));
        walletRepository.savePacks(req.packs().stream().map(p -> {
            PacksRecord r = new PacksRecord();
            r.setPacksId(p.id());
            r.setKind(p.kind());
            r.setAmount(p.amount());
            r.setPrice(p.price());
            r.setTag(p.tag() == null || p.tag().isBlank() ? null : p.tag().trim());
            r.setIsOn(p.active());
            return r;
        }).toList());
        adminRepository.audit(ctx.id(), Audit.PRICING_SAVE, "PRICING", null, "상품 " + req.packs().size() + "개", ctx.ip());
        return pricing();
    }

    public PageResult<AdminSettingDto.Purchase> purchases(Integer page, Integer size) {
        int p = PageResult.page(page);
        int s = PageResult.size(size);
        List<PurchasesRecord> list = walletRepository.purchases(p, s);
        Map<String, MembersRecord> members = memberRepository.findAll(list.stream().map(PurchasesRecord::getMembersId).toList());
        return new PageResult<>(list.stream().map(x -> new AdminSettingDto.Purchase(x.getPurchasesId(), AdminViews.who(members, x.getMembersId()),
                x.getPacksId(), x.getKind(), x.getAmount(), x.getPrice(), x.getPlatform(), x.getStatus(), Times.iso(x.getInsertDttm()))).toList(),
                p, s, walletRepository.purchaseCount());
    }

    /** 기본 규칙 — id · 설명 (shared/filter DEFAULT_FILTER 와 같게) */
    static final Map<String, String> BUILTIN_RULES = Map.of(
            "phone", "010-1234-5678 · 1234-5678(앞자리 빼기) · 02-123-4567 · 한글 숫자도 (가격 · 날짜는 빼요)",
            "account", "숫자 10~14자리 (띄어쓰기 · 하이픈 무시)",
            "email", "abc@mail.com",
            "url", "http · www · .com · .kr · 오픈채팅 주소",
            "messenger", "카톡 · 오픈채팅 · 텔레그램 · 인스타 · 라인 · DM");

    /* ---------- 금지어 ---------- */

    public AdminSettingDto.Filter filter() {
        return new AdminSettingDto.Filter(safetyRepository.rules().stream()
                .map(r -> new AdminSettingDto.Rule(r.getRuleId(), r.getLabel(), r.getDescription(), Boolean.TRUE.equals(r.getIsOn()), r.getKind(),
                        "WORDS".equals(r.getKind()) && r.getValueText() != null ? List.of(r.getValueText().split("\\n")) : null,
                        "PATTERN".equals(r.getKind()) ? r.getValueText() : null)).toList(),
                safetyRepository.words(), settings.filterAction());
    }

    @Transactional
    public AdminSettingDto.Filter saveFilter(AdminSettingRequest.Filter req, AdminCtx ctx) {
        // 규칙 — 목록 순서대로 저장, 목록에 없는 규칙은 지운 것 (기본 규칙은 다시 보내면 되살아남)
        List<String> keep = new java.util.ArrayList<>();
        int sort = 0;
        for (AdminSettingRequest.Rule r : req.rules()) {
            boolean builtin = r.kind() == null;
            if (builtin && !BUILTIN_RULES.containsKey(r.id())) {
                throw new DomainException(ApiError.BAD_REQUEST, "없는 기본 규칙이에요: " + r.id(), Map.of("field", "rules"));
            }
            String value = null;
            String desc = builtin ? BUILTIN_RULES.get(r.id()) : null;
            if ("WORDS".equals(r.kind())) {
                List<String> vs = r.values() == null ? List.of() : r.values().stream().map(String::trim).filter(w -> !w.isEmpty()).distinct().toList();
                if (vs.isEmpty()) {
                    throw new DomainException(ApiError.BAD_REQUEST, "「" + r.label() + "」 에 단어를 하나 이상 적어 주세요", Map.of("field", "rules"));
                }
                value = String.join("\n", vs);
                desc = String.join(" · ", vs);
            } else if ("PATTERN".equals(r.kind())) {
                String problem = r.pattern() == null || r.pattern().isBlank() ? "패턴을 적어 주세요" : MessageFilter.patternProblem(r.pattern());
                if (problem != null) {
                    throw new DomainException(ApiError.BAD_REQUEST, "「" + r.label() + "」 " + problem, Map.of("field", "rules"));
                }
                value = r.pattern();
                desc = "패턴 " + r.pattern();
            }
            String id = builtin ? r.id() : (r.id() == null || r.id().isBlank() || BUILTIN_RULES.containsKey(r.id()) ? Ids.newId() : r.id());
            safetyRepository.upsertRule(id, r.kind(), r.label().trim(), desc, value, r.on(), sort++);
            keep.add(id);
        }
        safetyRepository.deactivateRulesExcept(keep);
        safetyRepository.replaceWords(req.words().stream().map(String::trim).filter(w -> !w.isEmpty()).distinct().toList());
        settings.save(Map.of("filter.action", req.action()));
        filterService.reload();
        adminRepository.audit(ctx.id(), Audit.FILTER_SAVE, "FILTER", null, req.action() + " · 규칙 " + req.rules().size() + "개 · 단어 " + req.words().size() + "개", ctx.ip());
        return filter();
    }

    public AdminSettingDto.FilterTest testFilter(String text) {
        MessageFilter.Result r = filterService.check(text);
        return new AdminSettingDto.FilterTest(r.hits(), r.masked());
    }

    public PageResult<AdminSettingDto.FilterLog> filterLogs(Integer page, Integer size) {
        int p = PageResult.page(page);
        int s = PageResult.size(size);
        List<FilterLogsRecord> list = safetyRepository.logs(p, s);
        Map<String, MembersRecord> members = memberRepository.findAll(list.stream().map(FilterLogsRecord::getMembersId).toList());
        return new PageResult<>(list.stream().map(l -> new AdminSettingDto.FilterLog(l.getFilterLogsId(), AdminViews.who(members, l.getMembersId()),
                l.getRoomsId(), l.getHits(), l.getAction(), Times.iso(l.getInsertDttm()))).toList(), p, s, safetyRepository.logCount());
    }

    /* ---------- 운영 설정 ---------- */

    public Map<String, String> settings() {
        return settings.all();
    }

    public Map<String, String> saveSettings(AdminSettingRequest.Settings req, AdminCtx ctx) {
        if (req.autoExpandKm() < req.maxDistanceKm()) {
            throw new DomainException(ApiError.BAD_REQUEST, "넓힐 반경은 기본 반경보다 커야 해요", null);
        }
        settings.save(Map.of(
                "match.maxDistanceKm", String.valueOf(req.maxDistanceKm()),
                "match.autoExpandKm", String.valueOf(req.autoExpandKm()),
                "match.ageMin", String.valueOf(req.ageMin()),
                "review.hours", String.valueOf(req.reviewHours()),
                "review.minCount", String.valueOf(req.reviewMinCount()),
                "match.scoreGapSteps", req.scoreGapSteps(),
                "app.minVersion", req.minVersion(),
                "report.autoBan", String.valueOf(req.autoBanReports() == null ? settings.autoBanReports() : req.autoBanReports())));
        adminRepository.audit(ctx.id(), Audit.SETTINGS_SAVE, "SETTINGS", null, null, ctx.ip());
        return settings.all();
    }

    /* ---------- 조치 기록 ---------- */

    public PageResult<AdminSettingDto.AuditRow> audits(Integer page, Integer size) {
        int p = PageResult.page(page);
        int s = PageResult.size(size);
        Map<String, String> admins = adminRepository.names();
        return new PageResult<>(adminRepository.audits(p, s).stream().map(a -> new AdminSettingDto.AuditRow(a.getAdminAuditId(),
                admins.getOrDefault(a.getAdminsId(), "-"), a.getAction(), a.getTargetType(), a.getTargetId(), a.getDetail(), a.getIp(),
                Times.iso(a.getInsertDttm()))).toList(), p, s, adminRepository.auditCount());
    }
}
