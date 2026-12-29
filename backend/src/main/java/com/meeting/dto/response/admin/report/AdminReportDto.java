package com.meeting.dto.response.admin.report;

import java.util.List;

import com.meeting.dto.response.admin.Who;

/** 관리자 신고 목록 · 상세 (근거 대화는 상세에서만 · 열람 기록) */
public final class AdminReportDto {

    private AdminReportDto() {
    }

    public record Row(String id, Who reporter, Who target, String reason, String detail, String status, String action,
                      String createdAt, String handledBy, String handledAt) {
    }

    public record Evidence(String senderId, String kind, String text, String sentAt) {
    }

    public record Detail(Row report, String roomId, String memo, int targetReportCount, List<Evidence> evidence) {
    }
}
