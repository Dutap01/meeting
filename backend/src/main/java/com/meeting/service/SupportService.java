package com.meeting.service;

import java.util.List;
import java.util.Set;

import com.meeting.dto.request.site.SupportRequest;
import com.meeting.dto.response.site.SupportDto;
import com.meeting.jooq.tables.records.InquiriesRecord;
import com.meeting.jooq.tables.records.NoticesRecord;
import com.meeting.repository.SupportRepository;
import com.meeting.utils.ApiError;
import com.meeting.utils.DomainException;
import com.meeting.utils.Ids;
import com.meeting.utils.Times;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

/**
 * 고객센터 (docs/api.md 3-7) — 공지사항(고정 먼저 · 열면 읽음) · 자주 묻는 질문 · 1:1 문의(관리자가 답변하면 알림).
 */
@Service
@RequiredArgsConstructor
public class SupportService {

    /** 문의 종류 — shared/mocks INQUIRY_CATEGORIES 와 같다 */
    public static final List<String> CATEGORIES = List.of("계정 · 로그인", "매칭 · 탐색", "결제 · 충전", "신고 · 안전", "기타");

    private final SupportRepository supportRepository;

    public List<SupportDto.Notice> notices(String me) {
        Set<String> read = supportRepository.readNoticeIds(me);
        return supportRepository.notices().stream().map(n -> notice(n, read.contains(n.getNoticesId()))).toList();
    }

    public SupportDto.Notice openNotice(String me, String id) {
        NoticesRecord n = supportRepository.notice(id);
        if (n == null) {
            throw new DomainException(ApiError.NOT_FOUND);
        }
        supportRepository.readNotice(id, me);
        return notice(n, true);
    }

    static SupportDto.Notice notice(NoticesRecord n, boolean read) {
        return new SupportDto.Notice(n.getNoticesId(), n.getTag(), n.getTitle(), n.getBody(), Times.iso(n.getInsertDttm()),
                Boolean.TRUE.equals(n.getIsPinned()), read);
    }

    public List<SupportDto.Faq> faqs() {
        return supportRepository.faqs().stream().map(f -> new SupportDto.Faq(f.getQuestion(), f.getAnswer())).toList();
    }

    public List<SupportDto.Inquiry> myInquiries(String me) {
        return supportRepository.myInquiries(me).stream().map(SupportService::inquiry).toList();
    }

    static SupportDto.Inquiry inquiry(InquiriesRecord q) {
        return new SupportDto.Inquiry(q.getInquiriesId(), q.getCategory(), q.getTitle(), q.getBody(), Times.iso(q.getInsertDttm()),
                q.getStatus(), q.getAnswer(), Times.iso(q.getAnsweredDttm()));
    }

    public SupportDto.Inquiry ask(String me, SupportRequest.Ask req) {
        if (!CATEGORIES.contains(req.category())) {
            throw new DomainException(ApiError.BAD_REQUEST, "문의 종류를 골라 주세요", null);
        }
        String id = Ids.newId();
        supportRepository.insertInquiry(id, me, req.category(), req.title().trim(), req.body().trim());
        return inquiry(supportRepository.inquiry(id));
    }
}
