package com.meeting.service.admin;

import java.util.List;
import java.util.Map;

import com.meeting.dto.internal.AdminCtx;
import com.meeting.dto.request.admin.content.AdminContentRequest;
import com.meeting.dto.response.admin.content.AdminContentDto;
import com.meeting.jooq.tables.records.EventBannersRecord;
import com.meeting.jooq.tables.records.InquiriesRecord;
import com.meeting.jooq.tables.records.MembersRecord;
import com.meeting.jooq.tables.records.NoticesRecord;
import com.meeting.repository.AdminRepository;
import com.meeting.repository.MemberRepository;
import com.meeting.repository.SupportRepository;
import com.meeting.service.NotificationService;
import com.meeting.service.infra.FileStore;
import com.meeting.utils.ApiError;
import com.meeting.utils.Audit;
import com.meeting.utils.DomainException;
import com.meeting.utils.Ids;
import com.meeting.utils.PageResult;
import com.meeting.utils.Times;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * 콘텐츠 관리 — 이벤트 배너(W-09) · 공지사항(W-10) · 1:1 문의 답변(W-11).
 * 저장하면 앱에 바로 보인다. 삭제는 IS_ACTIVE=0. 답변하면 앱 알림 「1:1 상담에 답변이 왔어요」.
 */
@Service
@RequiredArgsConstructor
public class AdminContentService {

    private final SupportRepository supportRepository;
    private final MemberRepository memberRepository;
    private final AdminRepository adminRepository;
    private final NotificationService notificationService;
    private final FileStore files;

    /* ---------- 이벤트 배너 ---------- */

    public List<AdminContentDto.Event> events() {
        String today = Times.today().toString();
        return supportRepository.events().stream().map(e -> event(e, today)).toList();
    }

    private AdminContentDto.Event event(EventBannersRecord e, String today) {
        String s = e.getStartDate() == null ? null : e.getStartDate().toString();
        String en = e.getEndDate() == null ? null : e.getEndDate().toString();
        boolean live = Boolean.TRUE.equals(e.getIsShown()) && (s == null || s.compareTo(today) <= 0) && (en == null || en.compareTo(today) >= 0);
        return new AdminContentDto.Event(e.getEventBannersId(), e.getTitle(), e.getSub(), e.getEmoji(), files.url(e.getImageKey()),
                List.of(e.getColorFrom(), e.getColorTo()), e.getLink(), s, en, Boolean.TRUE.equals(e.getIsShown()), live, e.getSortOrder());
    }

    @Transactional
    public AdminContentDto.Event saveEvent(String id, AdminContentRequest.Event req, AdminCtx ctx) {
        if (req.startDate() != null && req.endDate() != null && req.endDate().isBefore(req.startDate())) {
            throw new DomainException(ApiError.BAD_REQUEST, "끝나는 날이 시작일보다 빨라요", null);
        }
        boolean isNew = id == null;
        if (!isNew && supportRepository.event(id) == null) {
            throw new DomainException(ApiError.NOT_FOUND);
        }
        EventBannersRecord e = new EventBannersRecord();
        e.setEventBannersId(isNew ? Ids.newId() : id);
        e.setTitle(req.title().trim());
        e.setSub(req.sub());
        e.setEmoji(req.emoji());
        e.setColorFrom(req.colorFrom() == null ? "#FF6B6B" : req.colorFrom());
        e.setColorTo(req.colorTo() == null ? "#FF9A76" : req.colorTo());
        e.setLink(req.link());
        e.setStartDate(req.startDate());
        e.setEndDate(req.endDate());
        e.setIsShown(req.shown());
        supportRepository.saveEvent(e, isNew);
        adminRepository.audit(ctx.id(), Audit.EVENT_SAVE, "EVENT", e.getEventBannersId(), e.getTitle(), ctx.ip());
        return event(supportRepository.event(e.getEventBannersId()), Times.today().toString());
    }

    public void showEvent(String id, boolean shown, AdminCtx ctx) {
        supportRepository.setEventShown(id, shown);
        adminRepository.audit(ctx.id(), Audit.EVENT_SAVE, "EVENT", id, shown ? "노출" : "숨김", ctx.ip());
    }

    public void deleteEvent(String id, AdminCtx ctx) {
        if (supportRepository.deactivateEvent(id) == 0) {
            throw new DomainException(ApiError.NOT_FOUND);
        }
        adminRepository.audit(ctx.id(), Audit.EVENT_DELETE, "EVENT", id, null, ctx.ip());
    }

    @Transactional
    public void reorderEvents(List<String> ids, AdminCtx ctx) {
        supportRepository.reorderEvents(ids);
        adminRepository.audit(ctx.id(), Audit.EVENT_SAVE, "EVENT", null, "순서 바꿈", ctx.ip());
    }

    /* ---------- 공지사항 ---------- */

    public List<AdminContentDto.Notice> notices() {
        return supportRepository.notices().stream().map(AdminContentService::notice).toList();
    }

    static AdminContentDto.Notice notice(NoticesRecord n) {
        return new AdminContentDto.Notice(n.getNoticesId(), n.getTag(), n.getTitle(), n.getBody(), Boolean.TRUE.equals(n.getIsPinned()),
                Times.iso(n.getInsertDttm()), Times.iso(n.getUpdateDttm()));
    }

    @Transactional
    public AdminContentDto.Notice saveNotice(String id, AdminContentRequest.Notice req, AdminCtx ctx) {
        String nid = id == null ? Ids.newId() : id;
        if (id == null) {
            supportRepository.insertNotice(nid, req.tag(), req.title().trim(), req.body().trim(), req.pinned(), ctx.id());
        } else if (supportRepository.updateNotice(id, req.tag(), req.title().trim(), req.body().trim(), req.pinned(), ctx.id()) == 0) {
            throw new DomainException(ApiError.NOT_FOUND);
        }
        adminRepository.audit(ctx.id(), Audit.NOTICE_SAVE, "NOTICE", nid, req.title(), ctx.ip());
        return notice(supportRepository.notice(nid));
    }

    public void deleteNotice(String id, AdminCtx ctx) {
        if (supportRepository.deactivateNotice(id) == 0) {
            throw new DomainException(ApiError.NOT_FOUND);
        }
        adminRepository.audit(ctx.id(), Audit.NOTICE_DELETE, "NOTICE", id, null, ctx.ip());
    }

    /* ---------- 1:1 문의 ---------- */

    public PageResult<AdminContentDto.Inquiry> inquiries(String status, Integer page, Integer size) {
        int p = PageResult.page(page);
        int s = PageResult.size(size);
        List<InquiriesRecord> list = supportRepository.inquiries(status, p, s);
        Map<String, MembersRecord> members = memberRepository.findAll(list.stream().map(InquiriesRecord::getMembersId).toList());
        Map<String, String> admins = adminRepository.names();
        return new PageResult<>(list.stream().map(q -> new AdminContentDto.Inquiry(q.getInquiriesId(), AdminViews.who(members, q.getMembersId()),
                q.getCategory(), q.getTitle(), q.getBody(), Times.iso(q.getInsertDttm()), q.getStatus(), q.getAnswer(),
                Times.iso(q.getAnsweredDttm()), q.getAnsweredBy() == null ? null : admins.getOrDefault(q.getAnsweredBy(), "-"))).toList(),
                p, s, supportRepository.inquiryCount(status));
    }

    /** 답변 · 답변 고치기 — 처음 답변일 때만 알림 */
    @Transactional
    public void answer(String id, String answer, AdminCtx ctx) {
        InquiriesRecord q = supportRepository.inquiry(id);
        if (q == null) {
            throw new DomainException(ApiError.NOT_FOUND);
        }
        boolean first = !"DONE".equals(q.getStatus());
        supportRepository.answer(id, answer.trim(), ctx.id());
        adminRepository.audit(ctx.id(), Audit.INQUIRY_ANSWER, "INQUIRY", id, first ? "답변" : "답변 고침", ctx.ip());
        if (first) {
            notificationService.send(q.getMembersId(), "ANSWER", "1:1 상담에 답변이 왔어요", q.getTitle(), "Support", "{\"tab\":\"mine\"}");
        }
    }
}
