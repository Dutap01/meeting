package com.meeting.dto.request.admin.report;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

/** 신고 처리 — NONE 이면 반려(DISMISSED), 그 밖은 처리(RESOLVED) + 대상 제재 */
public final class AdminReportRequest {

    private AdminReportRequest() {
    }

    public record Handle(@NotBlank @Pattern(regexp = "NONE|WARNING|SUSPEND_7|SUSPEND_30|BAN") String action,
                         @Size(max = 500) String memo) {
    }

    /** 운영팀 안내 — to: TARGET(신고 대상) · REPORTER(신고자) · BOTH(둘 다 · 대화방이 있으면 대화방에도) */
    public record OpsNotice(@NotBlank @Pattern(regexp = "TARGET|REPORTER|BOTH") String to,
                            @NotBlank @Size(max = 200) String text) {
    }
}
