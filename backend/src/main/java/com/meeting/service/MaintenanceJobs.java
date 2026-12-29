package com.meeting.service;

import com.meeting.repository.AuthRepository;
import com.meeting.repository.MemberRepository;
import com.meeting.repository.NotificationRepository;
import com.meeting.utils.Times;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

/** 정리 배치 — 정지 기간 끝난 회원 풀기(10분) · 만료 토큰 지우기 · 90일 지난 알림 지우기(매일 새벽 4시) */
@Slf4j
@Component
@RequiredArgsConstructor
public class MaintenanceJobs {

    private final MemberRepository memberRepository;
    private final AuthRepository authRepository;
    private final NotificationRepository notificationRepository;

    @Scheduled(fixedDelay = 600_000, initialDelay = 90_000)
    public void releaseSuspensions() {
        int n = memberRepository.releaseExpiredSuspensions(Times.now());
        if (n > 0) {
            log.info("정지 기간이 끝난 회원 {}명 해제", n);
        }
    }

    @Scheduled(cron = "0 0 4 * * *", zone = "Asia/Seoul")
    public void cleanUp() {
        authRepository.deleteExpiredTokens(Times.now());
        notificationRepository.deleteBefore(Times.now().minusDays(90));
    }
}
