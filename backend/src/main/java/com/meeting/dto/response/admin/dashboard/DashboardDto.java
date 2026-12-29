package com.meeting.dto.response.admin.dashboard;

import java.util.List;

import com.meeting.dto.response.admin.report.AdminReportDto;

/** 대시보드 — 오늘 숫자 · 14일 차트 · 먼저 볼 신고 */
public record DashboardDto(Today today, int pendingReports, int waitingInquiries, int activeNow, List<Day> chart,
                           List<AdminReportDto.Row> urgentReports) {

    public record Today(int joined, int matches, int likes, int messages, int revenue) {
    }

    public record Day(String date, int joined, int matches) {
    }
}
