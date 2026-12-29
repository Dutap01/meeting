package com.meeting.dto.request.admin.content;

import java.time.LocalDate;
import java.util.List;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

/** 이벤트 배너 · 공지사항 · 1:1 문의 답변 */
public final class AdminContentRequest {

    private AdminContentRequest() {
    }

    public record Event(@NotBlank @Size(max = 30, message = "제목은 30자까지예요") String title,
                        @Size(max = 60) String sub,
                        @Size(max = 8) String emoji,
                        @Pattern(regexp = "#[0-9A-Fa-f]{6}") String colorFrom,
                        @Pattern(regexp = "#[0-9A-Fa-f]{6}") String colorTo,
                        @NotBlank @Pattern(regexp = "NONE|Shop|Notice|Rate|Explore|Likes|EditProfile|Support") String link,
                        LocalDate startDate,
                        LocalDate endDate,
                        boolean shown) {
    }

    public record Shown(boolean shown) {
    }

    public record Order(@NotNull List<String> ids) {
    }

    public record Notice(@NotBlank @Pattern(regexp = "공지|이벤트|업데이트|점검") String tag,
                         @NotBlank @Size(min = 2, max = 40, message = "제목은 2~40자예요") String title,
                         @NotBlank @Size(min = 5, max = 1000, message = "내용은 5~1000자예요") String body,
                         boolean pinned) {
    }

    public record Answer(@NotBlank @Size(min = 5, max = 1000, message = "답변은 5~1000자예요") String answer) {
    }
}
