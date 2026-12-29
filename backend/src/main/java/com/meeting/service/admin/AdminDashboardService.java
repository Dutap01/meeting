package com.meeting.service.admin;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;

import com.meeting.dto.response.admin.dashboard.DashboardDto;
import com.meeting.repository.MatchRepository;
import com.meeting.repository.MemberRepository;
import com.meeting.repository.RoomRepository;
import com.meeting.repository.SafetyRepository;
import com.meeting.repository.SupportRepository;
import com.meeting.repository.WalletRepository;
import com.meeting.utils.Times;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

/**
 * 대시보드 (W-02) — 오늘 가입 · 매칭 · 좋아요 · 메시지 · 매출, 미처리 신고 · 답변 대기 문의, 14일 차트, 먼저 볼 신고 5건.
 * 「지금 접속 중」 은 최근 5분 안에 앱을 쓴 회원 수 (집계만 · 개인 표시 없음).
 */
@Service
@RequiredArgsConstructor
public class AdminDashboardService {

    private final MemberRepository memberRepository;
    private final RoomRepository roomRepository;
    private final MatchRepository matchRepository;
    private final WalletRepository walletRepository;
    private final SafetyRepository safetyRepository;
    private final SupportRepository supportRepository;
    private final AdminViews views;

    public DashboardDto dashboard() {
        LocalDateTime today = Times.today().atStartOfDay();
        LocalDateTime from = Times.today().minusDays(13).atStartOfDay();
        Map<LocalDate, Integer> joined = memberRepository.joinedPerDay(from);
        Map<LocalDate, Integer> matches = roomRepository.perDay(from);
        List<DashboardDto.Day> chart = new ArrayList<>();
        for (int i = 13; i >= 0; i--) {
            LocalDate d = Times.today().minusDays(i);
            chart.add(new DashboardDto.Day(d.toString(), joined.getOrDefault(d, 0), matches.getOrDefault(d, 0)));
        }
        return new DashboardDto(
                new DashboardDto.Today(memberRepository.countJoinedSince(today), roomRepository.countSince(today),
                        matchRepository.countLikesSince(today), roomRepository.countMessagesSince(today), walletRepository.revenueSince(today)),
                (int) safetyRepository.reportCount("PENDING"),
                (int) supportRepository.inquiryCount("WAIT"),
                memberRepository.countActiveSince(Times.now().minusMinutes(5)),
                chart,
                views.reportRows(safetyRepository.reports("PENDING", 0, 5)));
    }
}
