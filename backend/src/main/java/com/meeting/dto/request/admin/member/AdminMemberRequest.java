package com.meeting.dto.request.admin.member;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

/** 회원 상태 바꾸기 — 사유 필수 (제재 이력 · 조치 기록에 남음) */
public final class AdminMemberRequest {

    private AdminMemberRequest() {
    }

    /** level: SUSPEND_7 · SUSPEND_30 · BAN · RELEASE(해제) */
    public record Status(@NotBlank @Pattern(regexp = "SUSPEND_7|SUSPEND_30|BAN|RELEASE") String level,
                         @NotBlank(message = "사유를 적어 주세요") @Size(max = 500) String reason) {
    }
}
