package com.meeting.dto.request.site;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

/** 대화 요청 */
public final class ChatRequest {

    private ChatRequest() {
    }

    /** TEXT 는 text, IMAGE · VIDEO 는 먼저 올린 mediaId */
    public record Send(@NotBlank @Pattern(regexp = "TEXT|IMAGE|VIDEO") String kind,
                       @Size(max = 1000, message = "메시지는 1000자까지예요") String text,
                       String mediaId,
                       Integer durationSec) {
    }
}
