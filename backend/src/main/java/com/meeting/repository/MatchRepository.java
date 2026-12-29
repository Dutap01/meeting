package com.meeting.repository;

import static com.meeting.jooq.Tables.BLOCKS;
import static com.meeting.jooq.Tables.LIKE_REQUESTS;
import static com.meeting.jooq.Tables.PASSES;
import static com.meeting.jooq.Tables.RATINGS;

import java.util.HashSet;
import java.util.List;
import java.util.Set;

import com.meeting.jooq.tables.records.LikeRequestsRecord;
import com.meeting.utils.Times;
import lombok.RequiredArgsConstructor;
import org.jooq.DSLContext;
import org.springframework.stereotype.Repository;

/** 첫인상 평가 (RATINGS) · 좋아요 요청 (LIKE_REQUESTS) · 넘기기 (PASSES) · 차단 (BLOCKS) */
@Repository
@RequiredArgsConstructor
public class MatchRepository {

    private final DSLContext dsl;

    /* ---------- 첫인상 평가 ---------- */

    /** 한 사람에 한 번 — 이미 했으면 false */
    public boolean rate(String target, String rater, int score) {
        return dsl.insertInto(RATINGS)
                .set(RATINGS.TARGET_ID, target)
                .set(RATINGS.RATER_ID, rater)
                .set(RATINGS.SCORE, (byte) score)
                .onDuplicateKeyIgnore()
                .execute() > 0;
    }

    public List<Integer> scores(String target) {
        return dsl.select(RATINGS.SCORE).from(RATINGS).where(RATINGS.TARGET_ID.eq(target)).fetch(r -> r.value1().intValue());
    }

    public int ratedCount(String rater) {
        return dsl.fetchCount(RATINGS, RATINGS.RATER_ID.eq(rater));
    }

    /* ---------- 좋아요 요청 ---------- */

    public LikeRequestsRecord findLike(String id) {
        return dsl.selectFrom(LIKE_REQUESTS).where(LIKE_REQUESTS.LIKE_REQUESTS_ID.eq(id)).fetchOne();
    }

    public LikeRequestsRecord findPair(String from, String to) {
        return dsl.selectFrom(LIKE_REQUESTS).where(LIKE_REQUESTS.FROM_ID.eq(from).and(LIKE_REQUESTS.TO_ID.eq(to))).fetchOne();
    }

    public void insertLike(String id, String from, String to, String via) {
        dsl.insertInto(LIKE_REQUESTS)
                .set(LIKE_REQUESTS.LIKE_REQUESTS_ID, id)
                .set(LIKE_REQUESTS.FROM_ID, from)
                .set(LIKE_REQUESTS.TO_ID, to)
                .set(LIKE_REQUESTS.VIA, via)
                .execute();
    }

    /** PENDING 일 때만 바꾼다 — 바뀌었으면 true (두 번 누르기 막기) */
    public boolean respond(String id, String status) {
        return dsl.update(LIKE_REQUESTS)
                .set(LIKE_REQUESTS.STATUS, status)
                .set(LIKE_REQUESTS.RESPONDED_DTTM, Times.now())
                .where(LIKE_REQUESTS.LIKE_REQUESTS_ID.eq(id).and(LIKE_REQUESTS.STATUS.eq("PENDING"))).execute() > 0;
    }

    public List<LikeRequestsRecord> incoming(String me) {
        return dsl.selectFrom(LIKE_REQUESTS).where(LIKE_REQUESTS.TO_ID.eq(me).and(LIKE_REQUESTS.STATUS.eq("PENDING")))
                .orderBy(LIKE_REQUESTS.INSERT_DTTM.desc()).fetch();
    }

    public List<LikeRequestsRecord> outgoing(String me) {
        return dsl.selectFrom(LIKE_REQUESTS).where(LIKE_REQUESTS.FROM_ID.eq(me).and(LIKE_REQUESTS.STATUS.eq("PENDING")))
                .orderBy(LIKE_REQUESTS.INSERT_DTTM.desc()).fetch();
    }

    /** 내가 요청을 보낸 사람 (상태 무관) */
    public Set<String> requestedIds(String me) {
        return new HashSet<>(dsl.select(LIKE_REQUESTS.TO_ID).from(LIKE_REQUESTS).where(LIKE_REQUESTS.FROM_ID.eq(me)).fetch(LIKE_REQUESTS.TO_ID));
    }

    public int countLikesSince(java.time.LocalDateTime since) {
        return dsl.fetchCount(LIKE_REQUESTS, LIKE_REQUESTS.INSERT_DTTM.ge(since));
    }

    /* ---------- 넘기기 ---------- */

    public void pass(String me, String target) {
        dsl.insertInto(PASSES).set(PASSES.MEMBERS_ID, me).set(PASSES.TARGET_ID, target).onDuplicateKeyIgnore().execute();
    }

    public Set<String> passedIds(String me) {
        return new HashSet<>(dsl.select(PASSES.TARGET_ID).from(PASSES).where(PASSES.MEMBERS_ID.eq(me)).fetch(PASSES.TARGET_ID));
    }

    /* ---------- 차단 ---------- */

    public void block(String me, String target) {
        dsl.insertInto(BLOCKS).set(BLOCKS.MEMBERS_ID, me).set(BLOCKS.TARGET_ID, target).onDuplicateKeyIgnore().execute();
    }

    public void unblock(String me, String target) {
        dsl.deleteFrom(BLOCKS).where(BLOCKS.MEMBERS_ID.eq(me).and(BLOCKS.TARGET_ID.eq(target))).execute();
    }

    /** 내가 막았거나 나를 막은 사람 */
    public Set<String> blockedEither(String me) {
        Set<String> out = new HashSet<>(dsl.select(BLOCKS.TARGET_ID).from(BLOCKS).where(BLOCKS.MEMBERS_ID.eq(me)).fetch(BLOCKS.TARGET_ID));
        out.addAll(dsl.select(BLOCKS.MEMBERS_ID).from(BLOCKS).where(BLOCKS.TARGET_ID.eq(me)).fetch(BLOCKS.MEMBERS_ID));
        return out;
    }

    public boolean blockedBetween(String a, String b) {
        return dsl.fetchExists(BLOCKS, BLOCKS.MEMBERS_ID.eq(a).and(BLOCKS.TARGET_ID.eq(b))
                .or(BLOCKS.MEMBERS_ID.eq(b).and(BLOCKS.TARGET_ID.eq(a))));
    }

    public List<String> myBlocks(String me) {
        return dsl.select(BLOCKS.TARGET_ID).from(BLOCKS).where(BLOCKS.MEMBERS_ID.eq(me)).orderBy(BLOCKS.INSERT_DTTM.desc()).fetch(BLOCKS.TARGET_ID);
    }

}
