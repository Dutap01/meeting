package com.meeting.dto.request.site;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

/** 첫인상 평가 · 탐색 · 좋아요 · 차단 · 신고 요청 */
public final class MatchRequest {

    private MatchRequest() {
    }

    public record Rate(@NotBlank String target, @Min(1) @Max(5) int score) {
    }

    public record Target(@NotBlank String target) {
    }

    public record Like(@NotBlank String target, @NotBlank @Pattern(regexp = "NEARBY|RANDOM") String via) {
    }

    public record Report(@NotBlank String target,
                         @NotBlank @Pattern(regexp = "SEXUAL|ABUSE|SCAM|IMPERSONATION|MINOR|ETC") String reason,
                         @Size(max = 500) String detail,
                         String roomId,
                         Boolean attach) {

        /** 최근 대화를 근거로 첨부 — 신고자 동의 (없으면 첨부) */
        public boolean attachEvidence() {
            return attach == null || attach;
        }
    }
}
