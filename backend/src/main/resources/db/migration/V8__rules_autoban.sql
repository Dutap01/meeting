-- 2026-12-24 · 금지어 규칙 더하기 · 지우기 / 신고 누적 자동 영구 정지 / 좋아요 취소

-- 관리자가 더한 규칙 (단어 묶음 · 패턴) — 기본 규칙(phone · account · email · url · messenger)은 KIND 가 NULL
ALTER TABLE FILTER_RULES
    MODIFY RULE_ID    VARCHAR(36)  NOT NULL COMMENT '기본: phone · account · email · url · messenger / 더한 규칙: UUID',
    ADD COLUMN KIND        VARCHAR(10)  NULL COMMENT 'NULL = 기본 규칙 · WORDS = 단어 묶음 · PATTERN = 정규식' AFTER RULE_ID,
    ADD COLUMN VALUE_TEXT  VARCHAR(400) NULL COMMENT 'WORDS: 단어를 줄바꿈으로 · PATTERN: 정규식' AFTER DESCRIPTION,
    ADD COLUMN IS_ACTIVE   TINYINT(1)   NOT NULL DEFAULT 1 COMMENT '0 = 지움 (기본 규칙은 「되돌리기」 로 1)' AFTER IS_ON;

-- 좋아요 취소 (보낸 사람) — 쓴 하트는 돌려주지 않는다
ALTER TABLE LIKE_REQUESTS
    MODIFY STATUS VARCHAR(10) NOT NULL DEFAULT 'PENDING' COMMENT 'PENDING · ACCEPTED · DECLINED · CANCELED';

-- 자동 영구 정지 기준 — 서로 다른 신고자 수 (0 = 끔)
INSERT INTO APP_SETTINGS (SETTING_KEY, SETTING_VALUE) VALUES ('report.autoBan', '3')
    ON DUPLICATE KEY UPDATE SETTING_KEY = SETTING_KEY;
