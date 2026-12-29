package com.meeting.repository;

import static com.meeting.jooq.Tables.NOTIFICATIONS;

import java.time.LocalDateTime;
import java.util.List;

import com.meeting.jooq.tables.records.NotificationsRecord;
import com.meeting.utils.Ids;
import lombok.RequiredArgsConstructor;
import org.jooq.DSLContext;
import org.springframework.stereotype.Repository;

/** 앱 알림 (NOTIFICATIONS) — 최근 50개만 보여 준다 */
@Repository
@RequiredArgsConstructor
public class NotificationRepository {

    private final DSLContext dsl;

    public void insert(String memberId, String kind, String title, String body, String screen, String paramsJson) {
        dsl.insertInto(NOTIFICATIONS)
                .set(NOTIFICATIONS.NOTIFICATIONS_ID, Ids.newId())
                .set(NOTIFICATIONS.MEMBERS_ID, memberId)
                .set(NOTIFICATIONS.KIND, kind)
                .set(NOTIFICATIONS.TITLE, title)
                .set(NOTIFICATIONS.BODY, body)
                .set(NOTIFICATIONS.LINK_SCREEN, screen)
                .set(NOTIFICATIONS.LINK_PARAMS, paramsJson)
                .execute();
    }

    public List<NotificationsRecord> recent(String memberId, int limit) {
        return dsl.selectFrom(NOTIFICATIONS).where(NOTIFICATIONS.MEMBERS_ID.eq(memberId))
                .orderBy(NOTIFICATIONS.INSERT_DTTM.desc()).limit(limit).fetch();
    }

    public int countSince(String memberId, LocalDateTime since) {
        return dsl.fetchCount(NOTIFICATIONS, NOTIFICATIONS.MEMBERS_ID.eq(memberId)
                .and(since == null ? NOTIFICATIONS.INSERT_DTTM.isNotNull() : NOTIFICATIONS.INSERT_DTTM.gt(since)));
    }

    /** 오래된 알림 정리 (배치 · 90일) */
    public int deleteBefore(LocalDateTime before) {
        return dsl.deleteFrom(NOTIFICATIONS).where(NOTIFICATIONS.INSERT_DTTM.lt(before)).execute();
    }
}
