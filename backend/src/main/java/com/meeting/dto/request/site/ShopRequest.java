package com.meeting.dto.request.site;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;

/** 충전 — 스토어 결제가 끝난 뒤 영수증을 보낸다 (서버가 확인 후 지급) */
public final class ShopRequest {

    private ShopRequest() {
    }

    public record Purchase(@NotBlank String packId, @NotBlank @Pattern(regexp = "ANDROID|IOS") String platform, @NotBlank String receipt) {
    }
}
