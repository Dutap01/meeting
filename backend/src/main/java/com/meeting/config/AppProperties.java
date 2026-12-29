package com.meeting.config;

import org.springframework.boot.context.properties.ConfigurationProperties;

/** application.yml 의 app.* — 암호화 키 · 토큰 시간 · 파일 저장 · 임시 계정 · 첫 관리자 · CORS */
@ConfigurationProperties(prefix = "app")
public record AppProperties(String encKey, Token token, Storage storage, boolean demoSeed, AdminInit adminInit, String corsOrigins) {

    public record Token(int accessMinutes, int refreshDays) {
    }

    public record Storage(String root) {
    }

    public record AdminInit(String loginId, String password) {
    }
}
