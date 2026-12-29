package com.meeting.dto.response.site;

import java.util.List;

/** 알림 · 공지 · 고객센터 · 이벤트 배너 · 앱 설정값 응답 */
public final class SupportDto {

    private SupportDto() {
    }

    /** 알림 한 줄 — todo=true 는 해야 할 일(프로필 미완성 · 하트 소진)로 맨 위에 고정 */
    public record Notification(String id, String kind, String title, String body, String at, boolean isNew, boolean todo,
                               String screen, String params) {
    }

    public record Notifications(List<Notification> items, int unseen) {
    }

    public record Notice(String id, String tag, String title, String body, String at, boolean pinned, boolean read) {
    }

    public record Faq(String q, String a) {
    }

    public record Inquiry(String id, String category, String title, String body, String at, String status, String answer, String answeredAt) {
    }

    /** 홈 배너 — 이미지가 없으면 colors 그라데이션 */
    public record Event(String id, String title, String sub, String emoji, String imageUrl, List<String> colors, String link,
                        String startDate, String endDate) {
    }

    /** 앱이 처음에 받는 설정 — 금지어는 입력 칸 미리 안내용 (최종 검사는 서버) */
    public record Config(int freeLikes, int freeRandom, List<String> filterRules, List<String> filterWords, String filterAction,
                         int introMin, int photoMin, int photoMax, int heightMin, int heightMax, List<String> inquiryCategories,
                         String minVersion, List<com.meeting.service.rule.MessageFilter.CustomRule> filterCustom) {
    }
}
