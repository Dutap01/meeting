package com.meeting.repository;

import static com.meeting.jooq.Tables.MESSAGES;
import static com.meeting.jooq.Tables.ROOMS;
import static com.meeting.jooq.Tables.ROOM_READS;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.Collection;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;

import com.meeting.jooq.tables.records.MessagesRecord;
import com.meeting.jooq.tables.records.RoomsRecord;
import lombok.RequiredArgsConstructor;
import org.jooq.Condition;
import org.jooq.DSLContext;
import org.jooq.Field;
import org.jooq.impl.DSL;
import org.springframework.stereotype.Repository;

/** 대화방 (ROOMS) · 읽음 (ROOM_READS) · 메시지 (MESSAGES — 본문은 암호문) */
@Repository
@RequiredArgsConstructor
public class RoomRepository {

    private final DSLContext dsl;

    private static Condition memberOf(String me) {
        return ROOMS.MEMBER_A.eq(me).or(ROOMS.MEMBER_B.eq(me));
    }

    public RoomsRecord find(String id) {
        return dsl.selectFrom(ROOMS).where(ROOMS.ROOMS_ID.eq(id)).fetchOne();
    }

    public void insert(String id, String type, String a, String b) {
        dsl.insertInto(ROOMS).set(ROOMS.ROOMS_ID, id).set(ROOMS.TYPE, type).set(ROOMS.MEMBER_A, a).set(ROOMS.MEMBER_B, b).execute();
    }

    public List<RoomsRecord> mine(String me) {
        return dsl.selectFrom(ROOMS).where(memberOf(me).and(ROOMS.STATUS.ne("CLOSED_BY_ADMIN")))
                .orderBy(DSL.coalesce(ROOMS.LAST_MESSAGE_DTTM, ROOMS.INSERT_DTTM).desc()).fetch();
    }

    /** 지금 대화 중인 상대 */
    public Set<String> activePartners(String me) {
        Set<String> out = new HashSet<>();
        dsl.selectFrom(ROOMS).where(memberOf(me).and(ROOMS.STATUS.eq("ACTIVE")))
                .forEach(r -> out.add(r.getMemberA().equals(me) ? r.getMemberB() : r.getMemberA()));
        return out;
    }

    public RoomsRecord activeBetween(String a, String b) {
        return dsl.selectFrom(ROOMS)
                .where(ROOMS.STATUS.eq("ACTIVE").and(ROOMS.MEMBER_A.eq(a).and(ROOMS.MEMBER_B.eq(b)).or(ROOMS.MEMBER_A.eq(b).and(ROOMS.MEMBER_B.eq(a)))))
                .limit(1).fetchOne();
    }

    public void leave(String id, String by) {
        dsl.update(ROOMS).set(ROOMS.STATUS, "LEFT").set(ROOMS.LEFT_BY, by).where(ROOMS.ROOMS_ID.eq(id).and(ROOMS.STATUS.eq("ACTIVE"))).execute();
    }

    public void closeByAdmin(String id) {
        dsl.update(ROOMS).set(ROOMS.STATUS, "CLOSED_BY_ADMIN").where(ROOMS.ROOMS_ID.eq(id)).execute();
    }

    /** 회원이 영구 정지 · 탈퇴하면 그 회원의 열린 방을 닫는다 */
    public void closeAllOf(String memberId, String status) {
        dsl.update(ROOMS).set(ROOMS.STATUS, status).set(ROOMS.LEFT_BY, memberId)
                .where(memberOf(memberId).and(ROOMS.STATUS.eq("ACTIVE"))).execute();
    }

    /* ---------- 메시지 ---------- */

    public void insertMessage(String id, String roomId, String senderId, String kind, String bodyEnc, String mediaKey, Integer durationSec, LocalDateTime at) {
        dsl.insertInto(MESSAGES)
                .set(MESSAGES.MESSAGES_ID, id)
                .set(MESSAGES.ROOMS_ID, roomId)
                .set(MESSAGES.SENDER_ID, senderId)
                .set(MESSAGES.KIND, kind)
                .set(MESSAGES.BODY_ENC, bodyEnc)
                .set(MESSAGES.MEDIA_KEY, mediaKey)
                .set(MESSAGES.DURATION_SEC, durationSec)
                .set(MESSAGES.INSERT_DTTM, at)
                .execute();
        dsl.update(ROOMS).set(ROOMS.MESSAGE_COUNT, ROOMS.MESSAGE_COUNT.plus(1)).set(ROOMS.LAST_MESSAGE_DTTM, at)
                .where(ROOMS.ROOMS_ID.eq(roomId)).execute();
    }

    /** before 보다 앞 메시지 limit 개 (최신이 뒤로 오게 돌려서) */
    public List<MessagesRecord> messages(String roomId, LocalDateTime before, int limit) {
        Condition c = MESSAGES.ROOMS_ID.eq(roomId);
        if (before != null) {
            c = c.and(MESSAGES.INSERT_DTTM.lt(before));
        }
        List<MessagesRecord> list = new java.util.ArrayList<>(dsl.selectFrom(MESSAGES).where(c).orderBy(MESSAGES.INSERT_DTTM.desc()).limit(limit).fetch());
        java.util.Collections.reverse(list);
        return list;
    }

    public MessagesRecord lastMessage(String roomId) {
        return dsl.selectFrom(MESSAGES).where(MESSAGES.ROOMS_ID.eq(roomId)).orderBy(MESSAGES.INSERT_DTTM.desc()).limit(1).fetchOne();
    }

    /** 신고 근거 — 마지막 n 개 메시지 id (신고 시점 앞) */
    public List<String> recentMessageIds(String roomId, int n) {
        return dsl.select(MESSAGES.MESSAGES_ID).from(MESSAGES).where(MESSAGES.ROOMS_ID.eq(roomId))
                .orderBy(MESSAGES.INSERT_DTTM.desc()).limit(n).fetch(MESSAGES.MESSAGES_ID);
    }

    public List<MessagesRecord> messagesByIds(Collection<String> ids) {
        if (ids.isEmpty()) {
            return List.of();
        }
        return dsl.selectFrom(MESSAGES).where(MESSAGES.MESSAGES_ID.in(ids)).orderBy(MESSAGES.INSERT_DTTM.asc()).fetch();
    }

    /* ---------- 읽음 ---------- */

    public void markRead(String roomId, String memberId, LocalDateTime at) {
        dsl.insertInto(ROOM_READS)
                .set(ROOM_READS.ROOMS_ID, roomId).set(ROOM_READS.MEMBERS_ID, memberId).set(ROOM_READS.LAST_READ_DTTM, at)
                .onDuplicateKeyUpdate().set(ROOM_READS.LAST_READ_DTTM, DSL.greatest(ROOM_READS.LAST_READ_DTTM, DSL.val(at)))
                .execute();
    }

    public LocalDateTime lastRead(String roomId, String memberId) {
        return dsl.select(ROOM_READS.LAST_READ_DTTM).from(ROOM_READS)
                .where(ROOM_READS.ROOMS_ID.eq(roomId).and(ROOM_READS.MEMBERS_ID.eq(memberId))).fetchOne(ROOM_READS.LAST_READ_DTTM);
    }

    /** 방별 안 읽은 수 — 상대가 보낸 것 중 내가 읽은 시각 뒤 */
    public Map<String, Integer> unreadCounts(String me, Collection<String> roomIds) {
        if (roomIds.isEmpty()) {
            return Map.of();
        }
        Field<LocalDateTime> readAt = DSL.coalesce(DSL.field(DSL.select(ROOM_READS.LAST_READ_DTTM).from(ROOM_READS)
                .where(ROOM_READS.ROOMS_ID.eq(MESSAGES.ROOMS_ID).and(ROOM_READS.MEMBERS_ID.eq(me)))), DSL.val(LocalDateTime.of(2000, 1, 1, 0, 0)));
        return dsl.select(MESSAGES.ROOMS_ID, DSL.count()).from(MESSAGES)
                .where(MESSAGES.ROOMS_ID.in(roomIds).and(MESSAGES.SENDER_ID.ne(me)).and(MESSAGES.INSERT_DTTM.gt(readAt)))
                .groupBy(MESSAGES.ROOMS_ID).fetchMap(MESSAGES.ROOMS_ID, DSL.count());
    }

    /* ---------- 관리자 ---------- */

    public List<RoomsRecord> adminList(String status, int page, int size) {
        Condition c = status == null || status.isBlank() ? DSL.trueCondition() : ROOMS.STATUS.eq(status);
        return dsl.selectFrom(ROOMS).where(c).orderBy(ROOMS.INSERT_DTTM.desc()).limit(size).offset(page * size).fetch();
    }

    public long adminCount(String status) {
        return dsl.fetchCount(ROOMS, status == null || status.isBlank() ? DSL.trueCondition() : ROOMS.STATUS.eq(status));
    }

    public int countSince(LocalDateTime since) {
        return dsl.fetchCount(ROOMS, ROOMS.INSERT_DTTM.ge(since));
    }

    public Map<LocalDate, Integer> perDay(LocalDateTime since) {
        Field<LocalDate> day = DSL.cast(ROOMS.INSERT_DTTM, LocalDate.class);
        return dsl.select(day, DSL.count()).from(ROOMS).where(ROOMS.INSERT_DTTM.ge(since)).groupBy(day).fetchMap(day, DSL.count());
    }

    public int countMessagesSince(LocalDateTime since) {
        return dsl.fetchCount(MESSAGES, MESSAGES.INSERT_DTTM.ge(since));
    }
}
