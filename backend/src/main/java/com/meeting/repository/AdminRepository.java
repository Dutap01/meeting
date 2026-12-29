package com.meeting.repository;

import static com.meeting.jooq.Tables.ADMINS;
import static com.meeting.jooq.Tables.ADMIN_AUDIT;
import static com.meeting.jooq.Tables.APP_SETTINGS;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;

import com.meeting.jooq.tables.records.AdminAuditRecord;
import com.meeting.jooq.tables.records.AdminsRecord;
import com.meeting.utils.Ids;
import com.meeting.utils.Times;
import lombok.RequiredArgsConstructor;
import org.jooq.DSLContext;
import org.springframework.stereotype.Repository;

/** 관리자 (ADMINS) · 조치 기록 (ADMIN_AUDIT) · 운영 설정 (APP_SETTINGS) */
@Repository
@RequiredArgsConstructor
public class AdminRepository {

    private final DSLContext dsl;

    /* ---------- 관리자 ---------- */

    public AdminsRecord findByLoginId(String loginId) {
        return dsl.selectFrom(ADMINS).where(ADMINS.LOGIN_ID.eq(loginId).and(ADMINS.IS_ACTIVE.isTrue())).fetchOne();
    }

    public Map<String, String> names() {
        return dsl.select(ADMINS.ADMINS_ID, ADMINS.NAME).from(ADMINS).fetchMap(ADMINS.ADMINS_ID, ADMINS.NAME);
    }

    public int count() {
        return dsl.fetchCount(ADMINS);
    }

    public boolean exists(String loginId) {
        return dsl.fetchExists(ADMINS, ADMINS.LOGIN_ID.eq(loginId));
    }

    public void insert(String loginId, String passwordHash, String name, String role) {
        dsl.insertInto(ADMINS)
                .set(ADMINS.ADMINS_ID, Ids.newId())
                .set(ADMINS.LOGIN_ID, loginId)
                .set(ADMINS.PASSWORD_HASH, passwordHash)
                .set(ADMINS.NAME, name)
                .set(ADMINS.ROLE, role)
                .execute();
    }

    public void loginOk(String id) {
        dsl.update(ADMINS).set(ADMINS.FAIL_COUNT, 0).set(ADMINS.LOCKED_UNTIL, (LocalDateTime) null).set(ADMINS.LAST_LOGIN_DTTM, Times.now())
                .where(ADMINS.ADMINS_ID.eq(id)).execute();
    }

    public void loginFail(String id, int failCount, LocalDateTime lockedUntil) {
        dsl.update(ADMINS).set(ADMINS.FAIL_COUNT, failCount).set(ADMINS.LOCKED_UNTIL, lockedUntil).where(ADMINS.ADMINS_ID.eq(id)).execute();
    }

    /* ---------- 조치 기록 ---------- */

    public void audit(String adminId, String action, String targetType, String targetId, String detail, String ip) {
        dsl.insertInto(ADMIN_AUDIT)
                .set(ADMIN_AUDIT.ADMIN_AUDIT_ID, Ids.newId())
                .set(ADMIN_AUDIT.ADMINS_ID, adminId)
                .set(ADMIN_AUDIT.ACTION, action)
                .set(ADMIN_AUDIT.TARGET_TYPE, targetType)
                .set(ADMIN_AUDIT.TARGET_ID, targetId)
                .set(ADMIN_AUDIT.DETAIL, detail != null && detail.length() > 500 ? detail.substring(0, 500) : detail)
                .set(ADMIN_AUDIT.IP, ip)
                .execute();
    }

    public List<AdminAuditRecord> audits(int page, int size) {
        return dsl.selectFrom(ADMIN_AUDIT).orderBy(ADMIN_AUDIT.INSERT_DTTM.desc()).limit(size).offset(page * size).fetch();
    }

    public long auditCount() {
        return dsl.fetchCount(ADMIN_AUDIT);
    }

    /* ---------- 운영 설정 ---------- */

    public Map<String, String> settings() {
        return dsl.select(APP_SETTINGS.SETTING_KEY, APP_SETTINGS.SETTING_VALUE).from(APP_SETTINGS)
                .fetchMap(APP_SETTINGS.SETTING_KEY, APP_SETTINGS.SETTING_VALUE);
    }

    public void putSetting(String key, String value) {
        dsl.insertInto(APP_SETTINGS).set(APP_SETTINGS.SETTING_KEY, key).set(APP_SETTINGS.SETTING_VALUE, value)
                .onDuplicateKeyUpdate().set(APP_SETTINGS.SETTING_VALUE, value).execute();
    }
}
