package com.meeting.service.infra;

import java.util.List;

import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Component;

/**
 * 푸시 보내기 — 지금은 기록만 남긴다. 본 개발: FCM(안드로이드 · iOS 모두) HTTP v1 으로 보낸다.
 * 알림 설정(메시지 · 매칭 · 미리보기)은 NotificationService 에서 먼저 거른다.
 */
@Slf4j
@Component
public class PushSender {

    public void send(List<String> tokens, String title, String body) {
        if (tokens.isEmpty()) {
            return;
        }
        log.info("[푸시 · 미연동] 기기 {}대 — {}", tokens.size(), title);
    }
}
