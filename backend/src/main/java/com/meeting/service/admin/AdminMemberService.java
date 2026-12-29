package com.meeting.service.admin;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;

import com.meeting.dto.internal.AdminCtx;
import com.meeting.dto.request.admin.member.AdminMemberRequest;
import com.meeting.dto.response.admin.member.AdminMemberDto;
import com.meeting.jooq.tables.records.MemberPhotosRecord;
import com.meeting.jooq.tables.records.MembersRecord;
import com.meeting.repository.AdminRepository;
import com.meeting.repository.AuthRepository;
import com.meeting.repository.MemberRepository;
import com.meeting.repository.PhotoRepository;
import com.meeting.repository.RoomRepository;
import com.meeting.repository.SafetyRepository;
import com.meeting.service.MemberViews;
import com.meeting.service.TokenService;
import com.meeting.service.infra.FileStore;
import com.meeting.service.rule.ProfileRule;
import com.meeting.utils.ApiError;
import com.meeting.utils.Audit;
import com.meeting.utils.DomainException;
import com.meeting.utils.PageResult;
import com.meeting.utils.Times;
import com.meeting.service.SafetyService;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * 회원 관리 (W-03 · W-03b) — 목록(앱 가입 회원 포함 · 가입일 최신순) · 상세(점수 · 신고 · 제재 이력) · 정지 · 영구 정지 · 해제.
 * 상태를 바꾸면 사유가 제재 이력 · 조치 기록에 남고, 정지 · 영구 정지면 그 회원의 로그인을 끊는다(영구 정지는 방도 닫음).
 */
@Service
@RequiredArgsConstructor
public class AdminMemberService {

    private final MemberRepository memberRepository;
    private final PhotoRepository photoRepository;
    private final AuthRepository authRepository;
    private final SafetyRepository safetyRepository;
    private final RoomRepository roomRepository;
    private final AdminRepository adminRepository;
    private final TokenService tokenService;
    private final FileStore files;
    private final AdminViews views;

    public PageResult<AdminMemberDto.Row> list(String q, String status, Integer page, Integer size) {
        int p = PageResult.page(page);
        int s = PageResult.size(size);
        List<MembersRecord> list = memberRepository.adminList(q, status, p, s);
        Map<String, List<MemberPhotosRecord>> photos = photoRepository.listAll(list.stream().map(MembersRecord::getMembersId).toList());
        return new PageResult<>(list.stream().map(m -> row(m, photos.getOrDefault(m.getMembersId(), List.of()))).toList(), p, s,
                memberRepository.adminCount(q, status));
    }

    AdminMemberDto.Row row(MembersRecord m, List<MemberPhotosRecord> photos) {
        return new AdminMemberDto.Row(m.getMembersId(), m.getNickname(), m.getGender(), ProfileRule.age(m.getBirth(), Times.today()),
                m.getRegion(), m.getStatus(), MemberViews.score(m), m.getScoreCount(), m.getReportCount(), Times.iso(m.getInsertDttm()),
                Times.iso(m.getLastActiveDttm()), photos.isEmpty() ? null : files.url(photos.get(0).getFileKey()));
    }

    public AdminMemberDto.Detail detail(String id, AdminCtx ctx) {
        MembersRecord m = memberRepository.find(id);
        if (m == null) {
            throw new DomainException(ApiError.NOT_FOUND);
        }
        adminRepository.audit(ctx.id(), Audit.MEMBER_VIEW, "MEMBER", id, null, ctx.ip());
        List<MemberPhotosRecord> photos = photoRepository.list(id);
        Map<String, String> admins = adminRepository.names();
        return new AdminMemberDto.Detail(row(m, photos), m.getIntro(), MemberViews.interests(m),
                photos.stream().map(p -> files.url(p.getFileKey())).toList(), m.getJob(),
                m.getHeightCm() == null ? null : m.getHeightCm().intValue(), m.getEducation(), m.getLookingFor(),
                Times.iso(m.getReviewUntil()), Times.iso(m.getSuspendedUntil()),
                authRepository.ofMember(id).stream().map(a -> a.getProvider()).toList(),
                views.reportRows(safetyRepository.reportsOn(id)),
                safetyRepository.sanctions(id).stream().map(s -> new AdminMemberDto.Sanction(s.getLevel(), s.getReason(),
                        Times.iso(s.getUntilDttm()), admins.getOrDefault(s.getAdminsId(), SafetyService.AUTO_BY.equals(s.getAdminsId()) ? "자동" : "-"), Times.iso(s.getInsertDttm()))).toList());
    }

    @Transactional
    public void setStatus(String id, AdminMemberRequest.Status req, AdminCtx ctx) {
        if (memberRepository.find(id) == null) {
            throw new DomainException(ApiError.NOT_FOUND);
        }
        apply(id, req.level(), req.reason(), null, ctx);
    }

    /** 제재 적용 — 신고 처리에서도 쓴다. level: WARNING · SUSPEND_7 · SUSPEND_30 · BAN · RELEASE */
    @Transactional
    public void apply(String memberId, String level, String reason, String reportId, AdminCtx ctx) {
        LocalDateTime until = switch (level) {
            case "SUSPEND_7" -> Times.now().plusDays(7);
            case "SUSPEND_30" -> Times.now().plusDays(30);
            default -> null;
        };
        switch (level) {
            case "SUSPEND_7", "SUSPEND_30" -> {
                memberRepository.setStatus(memberId, "SUSPENDED", until);
                tokenService.revokeAll(memberId);
            }
            case "BAN" -> {
                memberRepository.setStatus(memberId, "BANNED", null);
                tokenService.revokeAll(memberId);
                roomRepository.closeAllOf(memberId, "CLOSED_BY_ADMIN");
            }
            case "RELEASE" -> memberRepository.setStatus(memberId, "ACTIVE", null);
            default -> {
                // WARNING — 상태는 그대로, 이력만
            }
        }
        safetyRepository.insertSanction(memberId, level, reason, reportId, until, ctx.id());
        adminRepository.audit(ctx.id(), Audit.MEMBER_STATUS, "MEMBER", memberId, level + " · " + reason, ctx.ip());
    }
}
