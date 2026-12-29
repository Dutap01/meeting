package com.meeting.dto.response.site;

/** 충전 응답 (남은 양은 QuotaRule.Quota 를 그대로) */
public final class ShopDto {

    private ShopDto() {
    }

    public record Pack(String id, String kind, int amount, int price, String tag) {
    }
}
