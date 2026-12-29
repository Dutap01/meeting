package com.meeting.service;

import lombok.RequiredArgsConstructor;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.stereotype.Service;

/** 실시간 밀어 주기 (/ws · STOMP) — /user/queue/messages (메시지 · 읽음) · /user/queue/notify (알림) */
@Service
@RequiredArgsConstructor
public class RealtimeService {

    private final SimpMessagingTemplate template;

    public void message(String memberId, Object payload) {
        template.convertAndSendToUser(memberId, "/queue/messages", payload);
    }

    public void notify(String memberId, Object payload) {
        template.convertAndSendToUser(memberId, "/queue/notify", payload);
    }
}
