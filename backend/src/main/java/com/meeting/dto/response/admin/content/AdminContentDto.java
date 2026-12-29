package com.meeting.dto.response.admin.content;

import java.util.List;

import com.meeting.dto.response.admin.Who;

/** 이벤트 배너 · 공지사항 · 1:1 문의 (관리자) */
public final class AdminContentDto {

    private AdminContentDto() {
    }

    public record Event(String id, String title, String sub, String emoji, String imageUrl, List<String> colors, String link,
                        String startDate, String endDate, boolean shown, boolean live, int order) {
    }

    public record Notice(String id, String tag, String title, String body, boolean pinned, String at, String updatedAt) {
    }

    public record Inquiry(String id, Who member, String category, String title, String body, String at, String status,
                          String answer, String answeredAt, String answeredBy) {
    }
}
