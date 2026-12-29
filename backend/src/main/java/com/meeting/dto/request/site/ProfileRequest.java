package com.meeting.dto.request.site;

import java.math.BigDecimal;
import java.util.List;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

/** 내 프로필 요청 — null 칸은 그대로 둔다 */
public final class ProfileRequest {

    private ProfileRequest() {
    }

    public record PromptItem(@NotBlank @Size(max = 30) String q, @Size(max = 100) String a) {
    }

    public record Patch(@Size(max = 500) String intro,
                        @Size(max = 10, message = "관심사는 10개까지예요") List<@Size(max = 20) String> interests,
                        @Size(max = 40) String job,
                        Integer heightCm,
                        @Size(max = 20) String education,
                        @Pattern(regexp = "|[EI][SN][TF][JP]") String mbti,
                        @Size(max = 20) String drinking,
                        @Size(max = 20) String smoking,
                        @Size(max = 20) String religion,
                        @Pattern(regexp = "|SERIOUS|FRIEND_FIRST|CASUAL") String lookingFor,
                        @Size(max = 5) List<@Valid PromptItem> prompts,
                        @Size(max = 40) String region,
                        BigDecimal lat,
                        BigDecimal lng) {
    }

    public record PhotoOrder(@NotNull List<String> ids) {
    }

    public record Notify(boolean message, boolean match, boolean preview) {
    }

    public record PushToken(@NotBlank @Size(max = 255) String token, @NotBlank @Pattern(regexp = "ANDROID|IOS") String platform) {
    }
}
