package com.meeting.repository;

import static com.meeting.jooq.Tables.EVENT_BANNERS;
import static com.meeting.jooq.Tables.FAQS;
import static com.meeting.jooq.Tables.INQUIRIES;
import static com.meeting.jooq.Tables.NOTICES;
import static com.meeting.jooq.Tables.NOTICE_READS;

import java.time.LocalDate;
import java.util.HashSet;
import java.util.List;
import java.util.Set;

import com.meeting.jooq.tables.records.EventBannersRecord;
import com.meeting.jooq.tables.records.FaqsRecord;
import com.meeting.jooq.tables.records.InquiriesRecord;
import com.meeting.jooq.tables.records.NoticesRecord;
import com.meeting.utils.Times;
import lombok.RequiredArgsConstructor;
import org.jooq.Condition;
import org.jooq.DSLContext;
import org.jooq.impl.DSL;
import org.springframework.stereotype.Repository;

/** 공지 (NOTICES · NOTICE_READS) · 자주 묻는 질문 (FAQS) · 1:1 문의 (INQUIRIES) · 이벤트 배너 (EVENT_BANNERS) */
@Repository
@RequiredArgsConstructor
public class SupportRepository {

    private final DSLContext dsl;

    /* ---------- 공지 ---------- */

    /** 고정 먼저 · 최신순 */
    public List<NoticesRecord> notices() {
        return dsl.selectFrom(NOTICES).where(NOTICES.IS_ACTIVE.isTrue())
                .orderBy(NOTICES.IS_PINNED.desc(), NOTICES.INSERT_DTTM.desc()).fetch();
    }

    public NoticesRecord notice(String id) {
        return dsl.selectFrom(NOTICES).where(NOTICES.NOTICES_ID.eq(id).and(NOTICES.IS_ACTIVE.isTrue())).fetchOne();
    }

    public void insertNotice(String id, String tag, String title, String body, boolean pinned, String adminId) {
        dsl.insertInto(NOTICES)
                .set(NOTICES.NOTICES_ID, id).set(NOTICES.TAG, tag).set(NOTICES.TITLE, title).set(NOTICES.BODY, body)
                .set(NOTICES.IS_PINNED, pinned).set(NOTICES.ADMINS_ID, adminId).execute();
    }

    public int updateNotice(String id, String tag, String title, String body, boolean pinned, String adminId) {
        return dsl.update(NOTICES).set(NOTICES.TAG, tag).set(NOTICES.TITLE, title).set(NOTICES.BODY, body)
                .set(NOTICES.IS_PINNED, pinned).set(NOTICES.ADMINS_ID, adminId)
                .where(NOTICES.NOTICES_ID.eq(id).and(NOTICES.IS_ACTIVE.isTrue())).execute();
    }

    public int deactivateNotice(String id) {
        return dsl.update(NOTICES).set(NOTICES.IS_ACTIVE, false).where(NOTICES.NOTICES_ID.eq(id)).execute();
    }

    public Set<String> readNoticeIds(String memberId) {
        return new HashSet<>(dsl.select(NOTICE_READS.NOTICES_ID).from(NOTICE_READS).where(NOTICE_READS.MEMBERS_ID.eq(memberId)).fetch(NOTICE_READS.NOTICES_ID));
    }

    public void readNotice(String noticeId, String memberId) {
        dsl.insertInto(NOTICE_READS).set(NOTICE_READS.NOTICES_ID, noticeId).set(NOTICE_READS.MEMBERS_ID, memberId).onDuplicateKeyIgnore().execute();
    }

    /* ---------- 자주 묻는 질문 ---------- */

    public List<FaqsRecord> faqs() {
        return dsl.selectFrom(FAQS).where(FAQS.IS_ACTIVE.isTrue()).orderBy(FAQS.SORT_ORDER.asc()).fetch();
    }

    /* ---------- 1:1 문의 ---------- */

    public void insertInquiry(String id, String memberId, String category, String title, String body) {
        dsl.insertInto(INQUIRIES)
                .set(INQUIRIES.INQUIRIES_ID, id).set(INQUIRIES.MEMBERS_ID, memberId).set(INQUIRIES.CATEGORY, category)
                .set(INQUIRIES.TITLE, title).set(INQUIRIES.BODY, body).execute();
    }

    public List<InquiriesRecord> myInquiries(String memberId) {
        return dsl.selectFrom(INQUIRIES).where(INQUIRIES.MEMBERS_ID.eq(memberId)).orderBy(INQUIRIES.INSERT_DTTM.desc()).fetch();
    }

    public InquiriesRecord inquiry(String id) {
        return dsl.selectFrom(INQUIRIES).where(INQUIRIES.INQUIRIES_ID.eq(id)).fetchOne();
    }

    private static Condition inquiryFilter(String status) {
        return status == null || status.isBlank() || "ALL".equals(status) ? DSL.trueCondition() : INQUIRIES.STATUS.eq(status);
    }

    public List<InquiriesRecord> inquiries(String status, int page, int size) {
        return dsl.selectFrom(INQUIRIES).where(inquiryFilter(status)).orderBy(INQUIRIES.INSERT_DTTM.desc()).limit(size).offset(page * size).fetch();
    }

    public long inquiryCount(String status) {
        return dsl.fetchCount(INQUIRIES, inquiryFilter(status));
    }

    public void answer(String id, String answer, String adminId) {
        dsl.update(INQUIRIES).set(INQUIRIES.STATUS, "DONE").set(INQUIRIES.ANSWER, answer).set(INQUIRIES.ANSWERED_BY, adminId)
                .set(INQUIRIES.ANSWERED_DTTM, Times.now()).where(INQUIRIES.INQUIRIES_ID.eq(id)).execute();
    }

    /* ---------- 이벤트 배너 ---------- */

    public List<EventBannersRecord> events() {
        return dsl.selectFrom(EVENT_BANNERS).where(EVENT_BANNERS.IS_ACTIVE.isTrue()).orderBy(EVENT_BANNERS.SORT_ORDER.asc()).fetch();
    }

    /** 앱 홈 — 노출 켜짐 · 기간 안 · 순서대로 */
    public List<EventBannersRecord> liveEvents(LocalDate today) {
        return dsl.selectFrom(EVENT_BANNERS)
                .where(EVENT_BANNERS.IS_ACTIVE.isTrue().and(EVENT_BANNERS.IS_SHOWN.isTrue())
                        .and(EVENT_BANNERS.START_DATE.isNull().or(EVENT_BANNERS.START_DATE.le(today)))
                        .and(EVENT_BANNERS.END_DATE.isNull().or(EVENT_BANNERS.END_DATE.ge(today))))
                .orderBy(EVENT_BANNERS.SORT_ORDER.asc()).fetch();
    }

    public EventBannersRecord event(String id) {
        return dsl.selectFrom(EVENT_BANNERS).where(EVENT_BANNERS.EVENT_BANNERS_ID.eq(id).and(EVENT_BANNERS.IS_ACTIVE.isTrue())).fetchOne();
    }

    /** 새로 · 고치기 — 새 배너는 맨 뒤 순서 */
    public void saveEvent(EventBannersRecord e, boolean isNew) {
        if (isNew) {
            Integer max = dsl.select(DSL.max(EVENT_BANNERS.SORT_ORDER)).from(EVENT_BANNERS).fetchOne(0, Integer.class);
            e.setSortOrder(max == null ? 0 : max + 1);
            dsl.insertInto(EVENT_BANNERS).set(e).execute();
        } else {
            dsl.update(EVENT_BANNERS)
                    .set(EVENT_BANNERS.TITLE, e.getTitle()).set(EVENT_BANNERS.SUB, e.getSub()).set(EVENT_BANNERS.EMOJI, e.getEmoji())
                    .set(EVENT_BANNERS.IMAGE_KEY, e.getImageKey()).set(EVENT_BANNERS.COLOR_FROM, e.getColorFrom()).set(EVENT_BANNERS.COLOR_TO, e.getColorTo())
                    .set(EVENT_BANNERS.LINK, e.getLink()).set(EVENT_BANNERS.START_DATE, e.getStartDate()).set(EVENT_BANNERS.END_DATE, e.getEndDate())
                    .set(EVENT_BANNERS.IS_SHOWN, e.getIsShown())
                    .where(EVENT_BANNERS.EVENT_BANNERS_ID.eq(e.getEventBannersId())).execute();
        }
    }

    public void setEventShown(String id, boolean shown) {
        dsl.update(EVENT_BANNERS).set(EVENT_BANNERS.IS_SHOWN, shown).where(EVENT_BANNERS.EVENT_BANNERS_ID.eq(id)).execute();
    }

    public int deactivateEvent(String id) {
        return dsl.update(EVENT_BANNERS).set(EVENT_BANNERS.IS_ACTIVE, false).where(EVENT_BANNERS.EVENT_BANNERS_ID.eq(id)).execute();
    }

    public void reorderEvents(List<String> ids) {
        for (int i = 0; i < ids.size(); i++) {
            dsl.update(EVENT_BANNERS).set(EVENT_BANNERS.SORT_ORDER, i).where(EVENT_BANNERS.EVENT_BANNERS_ID.eq(ids.get(i))).execute();
        }
    }
}
