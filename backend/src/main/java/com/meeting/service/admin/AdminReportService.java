package com.meeting.service.admin;

import java.util.List;

import com.meeting.dto.internal.AdminCtx;
import com.meeting.dto.request.admin.report.AdminReportRequest;
import com.meeting.dto.response.admin.report.AdminReportDto;
import com.meeting.jooq.tables.records.MembersRecord;
import com.meeting.jooq.tables.records.ReportsRecord;
import com.meeting.repository.AdminRepository;
import com.meeting.repository.MemberRepository;
import com.meeting.repository.RoomRepository;
import com.meeting.repository.SafetyRepository;
import com.meeting.service.ChatService;
import com.meeting.service.NotificationService;
import com.meeting.service.infra.FileStore;
import com.meeting.service.infra.MessageCipher;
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
 * 신고 처리 (W-05 · W-05b) — 목록 · 상세(근거 대화를 풀어 보여 주고 열람 기록) · 처리(제재 + 신고자에게 결과 알림).
 * 운영자가 볼 수 있는 대화는 신고에 붙은 근거 메시지뿐이다.
 */
@Service
@RequiredArgsConstructor
public class AdminReportService {

    private final SafetyRepository safetyRepository;
    private final MemberRepository memberRepository;
    private final RoomRepository roomRepository;
    private final AdminRepository adminRepository;
    private final MessageCipher cipher;
    private final FileStore files;
    private final NotificationService notificationService;
    private final ChatService chatService;
    private final AdminMemberService memberService;
    private final SafetyService safetyService;
    private final AdminViews views;

    public PageResult<AdminReportDto.Row> list(String status, Integer page, Integer size) {
        int p = PageResult.page(page);
        int s = PageResult.size(size);
        return new PageResult<>(views.reportRows(safetyRepository.reports(status, p, s)), p, s, safetyRepository.reportCount(status));
    }

    public AdminReportDto.Detail detail(String id, AdminCtx ctx) {
        ReportsRecord r = safetyRepository.report(id);
        if (r == null) {
            throw new DomainException(ApiError.NOT_FOUND);
        }
        adminRepository.audit(ctx.id(), Audit.REPORT_VIEW, "REPORT", id, null, ctx.ip());
        MembersRecord target = memberRepository.find(r.getTargetId());
        List<AdminReportDto.Evidence> evidence = roomRepository.messagesByIds(safetyRepository.evidenceIds(id)).stream()
                .map(m -> new AdminReportDto.Evidence(m.getSenderId(), m.getKind(),
                        "TEXT".equals(m.getKind()) || "SYSTEM".equals(m.getKind()) ? cipher.open(m.getBodyEnc()) : files.url(m.getMediaKey()),
                        Times.iso(m.getInsertDttm())))
                .toList();
        return new AdminReportDto.Detail(views.reportRows(List.of(r)).get(0), r.getRoomsId(), r.getMemo(), target == null ? 0 : target.getReportCount(), evidence);
    }

    @Transactional
    public void handle(String id, AdminReportRequest.Handle req, AdminCtx ctx) {
        ReportsRecord r = safetyRepository.report(id);
        if (r == null) {
            throw new DomainException(ApiError.NOT_FOUND);
        }
        boolean dismiss = "NONE".equals(req.action());
        if (!safetyRepository.handle(id, dismiss ? "DISMISSED" : "RESOLVED", req.action(), req.memo(), ctx.id())) {
            throw new DomainException(ApiError.BAD_REQUEST, "이미 처리한 신고예요", null);
        }
        if (!dismiss) {
            memberService.apply(r.getTargetId(), req.action(), "신고 처리 · " + (req.memo() == null ? r.getReason() : req.memo()), id, ctx);
            // 위반 확인 건이 기준에 닿으면 자동 영구 정지
            int n = safetyService.autoBan(r.getTargetId(), id);
            if (n > 0) {
                adminRepository.audit(ctx.id(), Audit.MEMBER_STATUS, "MEMBER", r.getTargetId(), "BAN · 신고 확인 " + n + "건 자동 영구 정지", ctx.ip());
            }
        }
        adminRepository.audit(ctx.id(), Audit.REPORT_HANDLE, "REPORT", id, req.action(), ctx.ip());
        notificationService.send(r.getReporterId(), "REPORT_RESULT", "신고하신 내용을 확인했어요",
                dismiss ? "운영 정책 위반을 찾지 못했어요. 불편하면 차단을 유지해 주세요." : "운영 정책에 따라 조치했어요. 알려 주셔서 고마워요.", null, null);
    }

    /**
     * 운영팀 안내 — 신고 건의 회원에게 앱 알림을 보낸다. BOTH 이고 대화방이 있으면 대화방에도 운영팀 안내로 남긴다.
     * 관리자가 대화에 직접 끼어들지 않고, 보낸 기록은 ADMIN_AUDIT 에 남는다.
     */
    @Transactional
    public void opsNotice(String id, AdminReportRequest.OpsNotice req, AdminCtx ctx) {
        ReportsRecord r = safetyRepository.report(id);
        if (r == null) {
            throw new DomainException(ApiError.NOT_FOUND);
        }
        String text = req.text().trim();
        List<String> to = switch (req.to()) {
            case "TARGET" -> List.of(r.getTargetId());
            case "REPORTER" -> List.of(r.getReporterId());
            default -> List.of(r.getTargetId(), r.getReporterId());
        };
        boolean inRoom = "BOTH".equals(req.to()) && r.getRoomsId() != null && roomRepository.find(r.getRoomsId()) != null;
        if (inRoom) {
            chatService.system(r.getRoomsId(), ChatService.OPS_SENDER, text);
        }
        String params = inRoom ? "{\"roomId\":\"" + r.getRoomsId() + "\"}" : null;
        for (String memberId : to) {
            notificationService.send(memberId, "OPS", "운영팀 안내", text, inRoom ? "ChatRoom" : null, params);
        }
        adminRepository.audit(ctx.id(), Audit.REPORT_OPS_NOTICE, "REPORT", id, req.to(), ctx.ip());
    }
}
