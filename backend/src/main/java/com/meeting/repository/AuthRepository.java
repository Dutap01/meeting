package com.meeting.repository;

import static com.meeting.jooq.Tables.APP_TOKENS;
import static com.meeting.jooq.Tables.MEMBER_AUTHS;
import static com.meeting.jooq.Tables.PHONE_VERIFICATIONS;
import static com.meeting.jooq.Tables.PUSH_TOKENS;

import java.time.LocalDateTime;
import java.util.List;

import com.meeting.jooq.tables.records.MemberAuthsRecord;
import com.meeting.jooq.tables.records.PhoneVerificationsRecord;
import com.meeting.utils.Ids;
import com.meeting.utils.Times;
import lombok.RequiredArgsConstructor;
import org.jooq.DSLContext;
import org.springframework.stereotype.Repository;

/** 로그인 수단 (MEMBER_AUTHS) · 앱 토큰 (APP_TOKENS) · 휴대폰 인증 (PHONE_VERIFICATIONS) · 푸시 토큰 */
@Repository
@RequiredArgsConstructor
public class AuthRepository {

    private final DSLContext dsl;

    /* ---------- 로그인 수단 ---------- */

    public MemberAuthsRecord findByLoginId(String loginId) {
        return dsl.selectFrom(MEMBER_AUTHS).where(MEMBER_AUTHS.LOGIN_ID.eq(loginId)).fetchOne();
    }

    public MemberAuthsRecord findSocial(String provider, String uid) {
        return dsl.selectFrom(MEMBER_AUTHS).where(MEMBER_AUTHS.PROVIDER.eq(provider).and(MEMBER_AUTHS.SOCIAL_UID.eq(uid))).fetchOne();
    }

    public List<MemberAuthsRecord> ofMember(String memberId) {
        return dsl.selectFrom(MEMBER_AUTHS).where(MEMBER_AUTHS.MEMBERS_ID.eq(memberId)).fetch();
    }

    public boolean loginIdTaken(String loginId) {
        return dsl.fetchExists(MEMBER_AUTHS, MEMBER_AUTHS.LOGIN_ID.eq(loginId));
    }

    public void insert(String memberId, String provider, String loginId, String passwordHash, String socialUid) {
        dsl.insertInto(MEMBER_AUTHS)
                .set(MEMBER_AUTHS.MEMBER_AUTHS_ID, Ids.newId())
                .set(MEMBER_AUTHS.MEMBERS_ID, memberId)
                .set(MEMBER_AUTHS.PROVIDER, provider)
                .set(MEMBER_AUTHS.LOGIN_ID, loginId)
                .set(MEMBER_AUTHS.PASSWORD_HASH, passwordHash)
                .set(MEMBER_AUTHS.SOCIAL_UID, socialUid)
                .execute();
    }

    public void setPassword(String memberId, String passwordHash) {
        dsl.update(MEMBER_AUTHS).set(MEMBER_AUTHS.PASSWORD_HASH, passwordHash)
                .where(MEMBER_AUTHS.MEMBERS_ID.eq(memberId).and(MEMBER_AUTHS.PROVIDER.eq("ID"))).execute();
    }

    /** 탈퇴 — 아이디 · 간편 로그인 연결을 풀어 같은 계정으로 다시 로그인되지 않게 (재가입은 휴대폰 해시로 30일 제한) */
    public void detach(String memberId) {
        dsl.update(MEMBER_AUTHS)
                .set(MEMBER_AUTHS.LOGIN_ID, (String) null)
                .set(MEMBER_AUTHS.SOCIAL_UID, (String) null)
                .set(MEMBER_AUTHS.PASSWORD_HASH, (String) null)
                .where(MEMBER_AUTHS.MEMBERS_ID.eq(memberId)).execute();
    }

    /* ---------- 토큰 ---------- */

    public void insertToken(String tokenHash, String memberId, String kind, LocalDateTime expire) {
        dsl.insertInto(APP_TOKENS)
                .set(APP_TOKENS.TOKEN_HASH, tokenHash)
                .set(APP_TOKENS.MEMBERS_ID, memberId)
                .set(APP_TOKENS.KIND, kind)
                .set(APP_TOKENS.EXPIRE_DTTM, expire)
                .execute();
    }

    /** 살아 있는 토큰의 회원 id — 없거나 만료면 null */
    public String tokenMember(String tokenHash, String kind) {
        return dsl.select(APP_TOKENS.MEMBERS_ID).from(APP_TOKENS)
                .where(APP_TOKENS.TOKEN_HASH.eq(tokenHash).and(APP_TOKENS.KIND.eq(kind)).and(APP_TOKENS.EXPIRE_DTTM.gt(Times.now())))
                .fetchOne(APP_TOKENS.MEMBERS_ID);
    }

    public void deleteToken(String tokenHash) {
        dsl.deleteFrom(APP_TOKENS).where(APP_TOKENS.TOKEN_HASH.eq(tokenHash)).execute();
    }

    public void deleteMemberTokens(String memberId) {
        dsl.deleteFrom(APP_TOKENS).where(APP_TOKENS.MEMBERS_ID.eq(memberId)).execute();
    }

    public int deleteExpiredTokens(LocalDateTime now) {
        return dsl.deleteFrom(APP_TOKENS).where(APP_TOKENS.EXPIRE_DTTM.le(now)).execute();
    }

    /* ---------- 휴대폰 인증 ---------- */

    public int countSentSince(String phoneHash, LocalDateTime since) {
        return dsl.fetchCount(PHONE_VERIFICATIONS, PHONE_VERIFICATIONS.PHONE_HASH.eq(phoneHash).and(PHONE_VERIFICATIONS.INSERT_DTTM.ge(since)));
    }

    public void insertVerification(String phoneHash, String codeHash, LocalDateTime expire) {
        dsl.insertInto(PHONE_VERIFICATIONS)
                .set(PHONE_VERIFICATIONS.PHONE_VERIFICATIONS_ID, Ids.newId())
                .set(PHONE_VERIFICATIONS.PHONE_HASH, phoneHash)
                .set(PHONE_VERIFICATIONS.CODE_HASH, codeHash)
                .set(PHONE_VERIFICATIONS.EXPIRE_DTTM, expire)
                .execute();
    }

    public PhoneVerificationsRecord latestVerification(String phoneHash) {
        return dsl.selectFrom(PHONE_VERIFICATIONS).where(PHONE_VERIFICATIONS.PHONE_HASH.eq(phoneHash))
                .orderBy(PHONE_VERIFICATIONS.INSERT_DTTM.desc()).limit(1).fetchOne();
    }

    public void incTries(String id) {
        dsl.update(PHONE_VERIFICATIONS).set(PHONE_VERIFICATIONS.TRIES, PHONE_VERIFICATIONS.TRIES.plus(1))
                .where(PHONE_VERIFICATIONS.PHONE_VERIFICATIONS_ID.eq(id)).execute();
    }

    public void markVerified(String id, String phoneTokenHash) {
        dsl.update(PHONE_VERIFICATIONS)
                .set(PHONE_VERIFICATIONS.VERIFIED_DTTM, Times.now())
                .set(PHONE_VERIFICATIONS.PHONE_TOKEN_HASH, phoneTokenHash)
                .where(PHONE_VERIFICATIONS.PHONE_VERIFICATIONS_ID.eq(id)).execute();
    }

    /** phoneToken → 휴대폰 해시 (인증 뒤 since 이후만) · 한 번 쓰면 지운다 */
    public String consumePhoneToken(String phoneTokenHash, LocalDateTime since) {
        PhoneVerificationsRecord r = dsl.selectFrom(PHONE_VERIFICATIONS)
                .where(PHONE_VERIFICATIONS.PHONE_TOKEN_HASH.eq(phoneTokenHash).and(PHONE_VERIFICATIONS.VERIFIED_DTTM.ge(since)))
                .fetchOne();
        if (r == null) {
            return null;
        }
        dsl.update(PHONE_VERIFICATIONS).set(PHONE_VERIFICATIONS.PHONE_TOKEN_HASH, (String) null)
                .where(PHONE_VERIFICATIONS.PHONE_VERIFICATIONS_ID.eq(r.getPhoneVerificationsId())).execute();
        return r.getPhoneHash();
    }

    /* ---------- 푸시 토큰 ---------- */

    public void savePushToken(String memberId, String token, String platform) {
        dsl.insertInto(PUSH_TOKENS)
                .set(PUSH_TOKENS.PUSH_TOKEN, token)
                .set(PUSH_TOKENS.MEMBERS_ID, memberId)
                .set(PUSH_TOKENS.PLATFORM, platform)
                .onDuplicateKeyUpdate()
                .set(PUSH_TOKENS.MEMBERS_ID, memberId)
                .set(PUSH_TOKENS.PLATFORM, platform)
                .execute();
    }

    public List<String> pushTokens(String memberId) {
        return dsl.select(PUSH_TOKENS.PUSH_TOKEN).from(PUSH_TOKENS).where(PUSH_TOKENS.MEMBERS_ID.eq(memberId)).fetch(PUSH_TOKENS.PUSH_TOKEN);
    }

    public void deletePushTokens(String memberId) {
        dsl.deleteFrom(PUSH_TOKENS).where(PUSH_TOKENS.MEMBERS_ID.eq(memberId)).execute();
    }
}
