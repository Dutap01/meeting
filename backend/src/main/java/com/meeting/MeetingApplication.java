package com.meeting;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.boot.context.properties.ConfigurationPropertiesScan;
import org.springframework.scheduling.annotation.EnableScheduling;

/**
 * 미팅 백엔드 시작점 — 앱 API(/api/app/**) · 관리자 API(/api/admin/**) · 실시간 대화(/ws).
 * 지금은 코드만 있고 앱 · 관리자 웹과 연동하지 않았다 (docs/api.md).
 */
@SpringBootApplication
@ConfigurationPropertiesScan
@EnableScheduling
public class MeetingApplication {

    public static void main(String[] args) {
        SpringApplication.run(MeetingApplication.class, args);
    }
}
