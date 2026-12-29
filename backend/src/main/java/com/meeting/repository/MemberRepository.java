package com.meeting.repository;

import static com.meeting.jooq.Tables.MEMBERS;
import static com.meeting.jooq.Tables.MEMBER_PHOTOS;
import static com.meeting.jooq.Tables.RATINGS;
import static org.jooq.impl.DSL.charLength;
import static org.jooq.impl.DSL.selectCount;
import static org.jooq.impl.DSL.trim;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.Collection;
import java.util.List;
import java.util.Map;

import com.meeting.dto.internal.NewMember;
import com.meeting.dto.internal.ProfilePatch;
import com.meeting.jooq.tables.records.MembersRecord;
import com.meeting.service.rule.ProfileRule;
import com.meeting.utils.Times;
import lombok.RequiredArgsConstructor;
import org.jooq.Condition;
import org.jooq.DSLContext;
import org.jooq.Field;
import org.jooq.UpdateSetMoreStep;
import org.jooq.impl.DSL;
import org.springframework.stereotype.Repository;

/** 회원 (MEMBERS) — 가입 · 프로필 · 상태 · 탐색 후보 · 첫인상 평가 대상 · 관리자 목록 */
@Repository
@RequiredArgsConstructor
public class MemberRepository {

    private final DSLContext dsl;

    /** 사진 3장 이상 · 자기소개 20자 이상 (매칭 가능한 프로필) */
    private static Condition profileReady() {
        Field<Integer> photos = selectCount().from(MEMBER_PHOTOS)
                .where(MEMBER_PHOTOS.MEMBERS_ID.eq(MEMBERS.MEMBERS_ID).and(MEMBER_PHOTOS.IS_ACTIVE.isTrue())).asField();
        return photos.ge(ProfileRule.PHOTO_MIN).and(charLength(trim(MEMBERS.INTRO)).ge(ProfileRule.INTRO_MIN));
    }

    public MembersRecord find(String id) {
        return dsl.selectFrom(MEMBERS).where(MEMBERS.MEMBERS_ID.eq(id)).fetchOne();
    }

    public Map<String, MembersRecord> findAll(Collection<String> ids) {
        if (ids.isEmpty()) {
            return Map.of();
        }
        return dsl.selectFrom(MEMBERS).where(MEMBERS.MEMBERS_ID.in(ids)).fetchMap(MEMBERS.MEMBERS_ID);
    }

    public String status(String id) {
        return dsl.select(MEMBERS.STATUS).from(MEMBERS).where(MEMBERS.MEMBERS_ID.eq(id)).fetchOne(MEMBERS.STATUS);
    }

    public boolean nicknameTaken(String nickname, String exceptId) {
        Condition c = MEMBERS.NICKNAME.eq(nickname.trim());
        if (exceptId != null) {
            c = c.and(MEMBERS.MEMBERS_ID.ne(exceptId));
        }
        return dsl.fetchExists(MEMBERS, c);
    }

    /** 같은 휴대폰 번호로 가입한 가장 최근 회원 (탈퇴 포함) */
    /** 이 번호로 영구 정지된 회원이 있는가 — 다시 가입 막기 */
    public boolean bannedByPhone(String phoneHash) {
        return dsl.fetchExists(MEMBERS, MEMBERS.PHONE_HASH.eq(phoneHash).and(MEMBERS.STATUS.eq("BANNED")));
    }

    public MembersRecord latestByPhone(String phoneHash) {
        return dsl.selectFrom(MEMBERS).where(MEMBERS.PHONE_HASH.eq(phoneHash)).orderBy(MEMBERS.INSERT_DTTM.desc()).limit(1).fetchOne();
    }

    public void insert(NewMember m) {
        dsl.insertInto(MEMBERS)
                .set(MEMBERS.MEMBERS_ID, m.id())
                .set(MEMBERS.NICKNAME, m.nickname().trim())
                .set(MEMBERS.GENDER, m.gender())
                .set(MEMBERS.BIRTH, m.birth())
                .set(MEMBERS.PHONE_HASH, m.phoneHash())
                .set(MEMBERS.PHONE_VERIFIED, m.phoneVerified())
                .set(MEMBERS.LAST_ACTIVE_DTTM, Times.now())
                .execute();
    }

    public void updateProfile(String id, ProfilePatch p) {
        UpdateSetMoreStep<MembersRecord> u = dsl.update(MEMBERS).set(MEMBERS.MEMBERS_ID, id);
        if (p.intro() != null) {
            u = u.set(MEMBERS.INTRO, p.intro().trim());
        }
        if (p.interests() != null) {
            u = u.set(MEMBERS.INTERESTS, String.join(",", p.interests()));
        }
        if (p.job() != null) {
            u = u.set(MEMBERS.JOB, blank(p.job()));
        }
        if (p.heightCm() != null) {
            u = u.set(MEMBERS.HEIGHT_CM, p.heightCm() == 0 ? null : p.heightCm().shortValue());
        }
        if (p.education() != null) {
            u = u.set(MEMBERS.EDUCATION, blank(p.education()));
        }
        if (p.mbti() != null) {
            u = u.set(MEMBERS.MBTI, blank(p.mbti()));
        }
        if (p.drinking() != null) {
            u = u.set(MEMBERS.DRINKING, blank(p.drinking()));
        }
        if (p.smoking() != null) {
            u = u.set(MEMBERS.SMOKING, blank(p.smoking()));
        }
        if (p.religion() != null) {
            u = u.set(MEMBERS.RELIGION, blank(p.religion()));
        }
        if (p.lookingFor() != null) {
            u = u.set(MEMBERS.LOOKING_FOR, blank(p.lookingFor()));
        }
        if (p.promptsJson() != null) {
            u = u.set(MEMBERS.PROMPTS, p.promptsJson());
        }
        if (p.region() != null) {
            u = u.set(MEMBERS.REGION, blank(p.region()));
        }
        if (p.lat() != null && p.lng() != null) {
            u = u.set(MEMBERS.LAT, p.lat()).set(MEMBERS.LNG, p.lng());
        }
        u.where(MEMBERS.MEMBERS_ID.eq(id)).execute();
    }

    private static String blank(String s) {
        return s.isBlank() ? null : s.trim();
    }

    /** 필수 프로필을 처음 채운 때 — 첫인상 평가 기간 시작 (이미 시작했으면 그대로) */
    public boolean startReviewIfNone(String id, LocalDateTime until) {
        return dsl.update(MEMBERS).set(MEMBERS.REVIEW_UNTIL, until)
                .where(MEMBERS.MEMBERS_ID.eq(id).and(MEMBERS.REVIEW_UNTIL.isNull())).execute() > 0;
    }

    public void setScore(String id, Double score, int count) {
        dsl.update(MEMBERS)
                .set(MEMBERS.SCORE, score == null ? null : BigDecimal.valueOf(score).setScale(1, RoundingMode.HALF_UP))
                .set(MEMBERS.SCORE_COUNT, count)
                .where(MEMBERS.MEMBERS_ID.eq(id)).execute();
    }

    public void extendReview(String id, LocalDateTime until) {
        dsl.update(MEMBERS).set(MEMBERS.REVIEW_UNTIL, until).where(MEMBERS.MEMBERS_ID.eq(id)).execute();
    }

    public void touch(String id) {
        dsl.update(MEMBERS).set(MEMBERS.LAST_ACTIVE_DTTM, Times.now()).where(MEMBERS.MEMBERS_ID.eq(id)).execute();
    }

    public void setNotify(String id, boolean message, boolean match, boolean preview) {
        dsl.update(MEMBERS).set(MEMBERS.NOTIFY_MESSAGE, message).set(MEMBERS.NOTIFY_MATCH, match).set(MEMBERS.NOTIFY_PREVIEW, preview)
                .where(MEMBERS.MEMBERS_ID.eq(id)).execute();
    }

    public void setNotiSeen(String id, LocalDateTime at) {
        dsl.update(MEMBERS).set(MEMBERS.NOTI_SEEN_DTTM, at).where(MEMBERS.MEMBERS_ID.eq(id)).execute();
    }

    public void setStatus(String id, String status, LocalDateTime suspendedUntil) {
        dsl.update(MEMBERS).set(MEMBERS.STATUS, status).set(MEMBERS.SUSPENDED_UNTIL, suspendedUntil)
                .where(MEMBERS.MEMBERS_ID.eq(id)).execute();
    }

    public void incReportCount(String id) {
        dsl.update(MEMBERS).set(MEMBERS.REPORT_COUNT, MEMBERS.REPORT_COUNT.plus(1)).where(MEMBERS.MEMBERS_ID.eq(id)).execute();
    }

    /** 탈퇴 — 닉네임은 풀어 주고(다른 사람이 쓸 수 있게) 프로필을 비운다. 파기는 정책 기간 뒤 배치 */
    public void withdraw(String id, String reason) {
        dsl.update(MEMBERS)
                .set(MEMBERS.STATUS, "WITHDRAWN")
                .set(MEMBERS.WITHDRAWN_DTTM, Times.now())
                .set(MEMBERS.WITHDRAW_REASON, reason)
                .set(MEMBERS.NICKNAME, DSL.concat(DSL.inline("탈퇴-"), DSL.substring(MEMBERS.MEMBERS_ID, 25, 12)))
                .set(MEMBERS.INTRO, (String) null)
                .set(MEMBERS.PROMPTS, (String) null)
                .where(MEMBERS.MEMBERS_ID.eq(id)).execute();
    }

    /** 정지 기간이 끝난 회원 → ACTIVE (배치) */
    public int releaseExpiredSuspensions(LocalDateTime now) {
        return dsl.update(MEMBERS).set(MEMBERS.STATUS, "ACTIVE").set(MEMBERS.SUSPENDED_UNTIL, (LocalDateTime) null)
                .where(MEMBERS.STATUS.eq("SUSPENDED").and(MEMBERS.SUSPENDED_UNTIL.le(now))).execute();
    }

    /**
     * 탐색 후보 — 이성 · 이용 중 · 평가 끝 · 프로필 완성 · 나이 조건 · 제외 목록 밖. 정렬 · 거리 · 점수 단계는 서비스에서.
     */
    public List<MembersRecord> candidates(String me, String myGender, Collection<String> exclude, int ageMin, int limit) {
        LocalDate maxBirth = Times.today().minusYears(ageMin);
        Condition c = MEMBERS.STATUS.eq("ACTIVE")
                .and(MEMBERS.GENDER.ne(myGender))
                .and(MEMBERS.MEMBERS_ID.ne(me))
                .and(MEMBERS.REVIEW_UNTIL.isNotNull().and(MEMBERS.REVIEW_UNTIL.le(Times.now())))
                .and(MEMBERS.BIRTH.le(maxBirth))
                .and(profileReady());
        if (!exclude.isEmpty()) {
            c = c.and(MEMBERS.MEMBERS_ID.notIn(exclude));
        }
        return dsl.selectFrom(MEMBERS).where(c).orderBy(MEMBERS.LAST_ACTIVE_DTTM.desc()).limit(limit).fetch();
    }

    /** 첫인상 평가할 사람 — 평가 기간 중인 이성 중 아직 내가 안 한 사람 */
    public List<MembersRecord> reviewTodo(String me, String myGender, int limit) {
        return dsl.selectFrom(MEMBERS)
                .where(MEMBERS.STATUS.eq("ACTIVE")
                        .and(MEMBERS.GENDER.ne(myGender))
                        .and(MEMBERS.REVIEW_UNTIL.gt(Times.now()))
                        .and(DSL.notExists(DSL.selectOne().from(RATINGS)
                                .where(RATINGS.TARGET_ID.eq(MEMBERS.MEMBERS_ID).and(RATINGS.RATER_ID.eq(me))))))
                .orderBy(MEMBERS.REVIEW_UNTIL.asc())
                .limit(limit).fetch();
    }

    /** 평가 기간이 끝났는데 점수가 아직 안 정해진 회원 (배치) */
    public List<MembersRecord> reviewEnded(LocalDateTime now) {
        return dsl.selectFrom(MEMBERS)
                .where(MEMBERS.REVIEW_UNTIL.le(now).and(MEMBERS.SCORE.isNull()).and(MEMBERS.STATUS.ne("WITHDRAWN")))
                .limit(500).fetch();
    }

    /* ---------- 관리자 ---------- */

    private static Condition adminFilter(String q, String status) {
        Condition c = DSL.trueCondition();
        if (q != null && !q.isBlank()) {
            c = c.and(MEMBERS.NICKNAME.containsIgnoreCase(q.trim()).or(MEMBERS.MEMBERS_ID.eq(q.trim())));
        }
        if (status != null && !status.isBlank()) {
            c = c.and(MEMBERS.STATUS.eq(status));
        }
        return c;
    }

    public List<MembersRecord> adminList(String q, String status, int page, int size) {
        return dsl.selectFrom(MEMBERS).where(adminFilter(q, status))
                .orderBy(MEMBERS.INSERT_DTTM.desc()).limit(size).offset(page * size).fetch();
    }

    public long adminCount(String q, String status) {
        return dsl.fetchCount(MEMBERS, adminFilter(q, status));
    }

    public int countJoinedSince(LocalDateTime since) {
        return dsl.fetchCount(MEMBERS, MEMBERS.INSERT_DTTM.ge(since));
    }

    public int countActiveSince(LocalDateTime since) {
        return dsl.fetchCount(MEMBERS, MEMBERS.LAST_ACTIVE_DTTM.ge(since).and(MEMBERS.STATUS.eq("ACTIVE")));
    }

    public int countByStatus(String status) {
        return dsl.fetchCount(MEMBERS, MEMBERS.STATUS.eq(status));
    }

    /** 날짜별 가입 수 (차트) */
    public Map<LocalDate, Integer> joinedPerDay(LocalDateTime since) {
        Field<LocalDate> day = DSL.cast(MEMBERS.INSERT_DTTM, LocalDate.class);
        return dsl.select(day, DSL.count()).from(MEMBERS).where(MEMBERS.INSERT_DTTM.ge(since)).groupBy(day)
                .fetchMap(day, DSL.count());
    }
}
