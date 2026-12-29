package com.meeting.dto.request.site;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

/** 1:1 문의 */
public final class SupportRequest {

    private SupportRequest() {
    }

    public record Ask(@NotBlank String category,
                      @NotBlank @Size(min = 2, max = 60, message = "제목은 2~60자예요") String title,
                      @NotBlank @Size(min = 10, max = 2000, message = "내용은 10자 이상 적어 주세요") String body) {
    }
}
