package com.meeting.repository;

import static com.meeting.jooq.Tables.FILTER_LOGS;
import static com.meeting.jooq.Tables.FILTER_RULES;
import static com.meeting.jooq.Tables.FILTER_WORDS;
import static com.meeting.jooq.Tables.REPORTS;
import static com.meeting.jooq.Tables.REPORT_EVIDENCE;
import static com.meeting.jooq.Tables.SANCTIONS;

import java.time.LocalDateTime;
import java.util.List;

import com.meeting.jooq.tables.records.FilterLogsRecord;
import com.meeting.jooq.tables.records.FilterRulesRecord;
import com.meeting.jooq.tables.records.ReportsRecord;
import com.meeting.jooq.tables.records.SanctionsRecord;
import com.meeting.utils.Ids;
import com.meeting.utils.Times;
import lombok.RequiredArgsConstructor;
import org.jooq.Condition;
import org.jooq.DSLContext;
import org.jooq.impl.DSL;
import org.springframework.stereotype.Repository;

/** 신고 (REPORTS · REPORT_EVIDENCE) · 제재 (SANCTIONS) · 금지어 (FILTER_RULES · FILTER_WORDS · FILTER_LOGS) */
@Repository
@RequiredArgsConstructor
public class SafetyRepository {

    private final DSLContext dsl;

    /* ---------- 신고 ---------- */

    public void insertReport(String id, String reporter, String target, String roomId, String reason, String detail) {
        dsl.insertInto(REPORTS)
                .set(REPORTS.REPORTS_ID, id)
                .set(REPORTS.REPORTER_ID, reporter)
                .set(REPORTS.TARGET_ID, target)
                .set(REPORTS.ROOMS_ID, roomId)
                .set(REPORTS.REASON, reason)
                .set(REPORTS.DETAIL, detail)
                .execute();
    }

    public void addEvidence(String reportId, List<String> messageIds) {
        for (String m : messageIds) {
            dsl.insertInto(REPORT_EVIDENCE).set(REPORT_EVIDENCE.REPORTS_ID, reportId).set(REPORT_EVIDENCE.MESSAGES_ID, m).onDuplicateKeyIgnore().execute();
        }
    }

    public List<String> evidenceIds(String reportId) {
        return dsl.select(REPORT_EVIDENCE.MESSAGES_ID).from(REPORT_EVIDENCE).where(REPORT_EVIDENCE.REPORTS_ID.eq(reportId)).fetch(REPORT_EVIDENCE.MESSAGES_ID);
    }

    public ReportsRecord report(String id) {
        return dsl.selectFrom(REPORTS).where(REPORTS.REPORTS_ID.eq(id)).fetchOne();
    }

    private static Condition reportFilter(String status) {
        return status == null || status.isBlank() ? DSL.trueCondition() : REPORTS.STATUS.eq(status);
    }

    public List<ReportsRecord> reports(String status, int page, int size) {
        return dsl.selectFrom(REPORTS).where(reportFilter(status)).orderBy(REPORTS.INSERT_DTTM.desc()).limit(size).offset(page * size).fetch();
    }

    public long reportCount(String status) {
        return dsl.fetchCount(REPORTS, reportFilter(status));
    }

    public List<ReportsRecord> reportsOn(String target) {
        return dsl.selectFrom(REPORTS).where(REPORTS.TARGET_ID.eq(target)).orderBy(REPORTS.INSERT_DTTM.desc()).fetch();
    }

    /** 관리자가 위반으로 확인(RESOLVED)한 신고의 서로 다른 신고자 수 — 자동 영구 정지 기준 */
    public int confirmedReporters(String target) {
        return dsl.fetchCount(dsl.selectDistinct(REPORTS.REPORTER_ID).from(REPORTS)
                .where(REPORTS.TARGET_ID.eq(target).and(REPORTS.STATUS.eq("RESOLVED"))));
    }

    /** PENDING 일 때만 처리 — 처리됐으면 true */
    public boolean handle(String id, String status, String action, String memo, String adminId) {
        return dsl.update(REPORTS)
                .set(REPORTS.STATUS, status)
                .set(REPORTS.ACTION, action)
                .set(REPORTS.MEMO, memo)
                .set(REPORTS.HANDLED_BY, adminId)
                .set(REPORTS.HANDLED_DTTM, Times.now())
                .where(REPORTS.REPORTS_ID.eq(id).and(REPORTS.STATUS.eq("PENDING"))).execute() > 0;
    }

    /* ---------- 제재 ---------- */

    public void insertSanction(String memberId, String level, String reason, String reportId, LocalDateTime until, String adminId) {
        dsl.insertInto(SANCTIONS)
                .set(SANCTIONS.SANCTIONS_ID, Ids.newId())
                .set(SANCTIONS.MEMBERS_ID, memberId)
                .set(SANCTIONS.LEVEL, level)
                .set(SANCTIONS.REASON, reason)
                .set(SANCTIONS.REPORTS_ID, reportId)
                .set(SANCTIONS.UNTIL_DTTM, until)
                .set(SANCTIONS.ADMINS_ID, adminId)
                .execute();
    }

    public List<SanctionsRecord> sanctions(String memberId) {
        return dsl.selectFrom(SANCTIONS).where(SANCTIONS.MEMBERS_ID.eq(memberId)).orderBy(SANCTIONS.INSERT_DTTM.desc()).fetch();
    }

    /* ---------- 금지어 ---------- */

    /** 지우지 않은 규칙 (기본 + 더한 것) */
    public List<FilterRulesRecord> rules() {
        return dsl.selectFrom(FILTER_RULES).where(FILTER_RULES.IS_ACTIVE.isTrue()).orderBy(FILTER_RULES.SORT_ORDER.asc()).fetch();
    }

    /** 규칙 저장 — 있으면 고치고(지웠던 기본 규칙은 되살림) 없으면 넣는다 */
    public void upsertRule(String id, String kind, String label, String desc, String value, boolean on, int sort) {
        dsl.insertInto(FILTER_RULES)
                .set(FILTER_RULES.RULE_ID, id).set(FILTER_RULES.KIND, kind).set(FILTER_RULES.LABEL, label)
                .set(FILTER_RULES.DESCRIPTION, desc).set(FILTER_RULES.VALUE_TEXT, value)
                .set(FILTER_RULES.IS_ON, on).set(FILTER_RULES.IS_ACTIVE, true).set(FILTER_RULES.SORT_ORDER, sort)
                .onDuplicateKeyUpdate()
                .set(FILTER_RULES.LABEL, label).set(FILTER_RULES.DESCRIPTION, desc).set(FILTER_RULES.VALUE_TEXT, value)
                .set(FILTER_RULES.IS_ON, on).set(FILTER_RULES.IS_ACTIVE, true).set(FILTER_RULES.SORT_ORDER, sort)
                .execute();
    }

    /** 목록에 없는 규칙은 지운 것으로 (IS_ACTIVE=0) */
    public void deactivateRulesExcept(java.util.Collection<String> keep) {
        dsl.update(FILTER_RULES).set(FILTER_RULES.IS_ACTIVE, false)
                .where(keep.isEmpty() ? DSL.trueCondition() : FILTER_RULES.RULE_ID.notIn(keep)).execute();
    }

    public void setRule(String id, boolean on) {
        dsl.update(FILTER_RULES).set(FILTER_RULES.IS_ON, on).where(FILTER_RULES.RULE_ID.eq(id)).execute();
    }

    public List<String> words() {
        return dsl.select(FILTER_WORDS.WORD).from(FILTER_WORDS).orderBy(FILTER_WORDS.INSERT_DTTM.asc()).fetch(FILTER_WORDS.WORD);
    }

    /** 금지어 목록 통째로 바꾸기 (관리자 저장) */
    public void replaceWords(List<String> words) {
        dsl.deleteFrom(FILTER_WORDS).execute();
        for (String w : words) {
            dsl.insertInto(FILTER_WORDS).set(FILTER_WORDS.FILTER_WORDS_ID, Ids.newId()).set(FILTER_WORDS.WORD, w).onDuplicateKeyIgnore().execute();
        }
    }

    public void insertLog(String memberId, String roomId, String hits, String action) {
        dsl.insertInto(FILTER_LOGS)
                .set(FILTER_LOGS.FILTER_LOGS_ID, Ids.newId())
                .set(FILTER_LOGS.MEMBERS_ID, memberId)
                .set(FILTER_LOGS.ROOMS_ID, roomId)
                .set(FILTER_LOGS.HITS, hits.length() > 300 ? hits.substring(0, 300) : hits)
                .set(FILTER_LOGS.ACTION, action)
                .execute();
    }

    public List<FilterLogsRecord> logs(int page, int size) {
        return dsl.selectFrom(FILTER_LOGS).orderBy(FILTER_LOGS.INSERT_DTTM.desc()).limit(size).offset(page * size).fetch();
    }

    public long logCount() {
        return dsl.fetchCount(FILTER_LOGS);
    }
}
