package com.meeting.dto.response.admin.setting;

import java.util.List;
import java.util.Map;

import com.meeting.dto.response.admin.Who;

/** 요금 · 충전 기록 · 금지어 · 운영 설정 · 조치 기록 (관리자) */
public final class AdminSettingDto {

    private AdminSettingDto() {
    }

    public record Pack(String id, String kind, int amount, int price, String tag, boolean active) {
    }

    public record Pricing(Map<String, Integer> free, List<Pack> packs) {
    }

    public record Purchase(String id, Who member, String packId, String kind, int amount, int price, String platform, String status, String at) {
    }

    /** kind 가 null 이면 기본 규칙 */
    public record Rule(String id, String label, String desc, boolean on, String kind, List<String> values, String pattern) {
    }

    public record Filter(List<Rule> rules, List<String> words, String action) {
    }

    public record FilterTest(List<String> hits, String masked) {
    }

    public record FilterLog(String id, Who member, String roomId, String hits, String action, String at) {
    }

    public record AuditRow(String id, String admin, String action, String targetType, String targetId, String detail, String ip, String at) {
    }
}
