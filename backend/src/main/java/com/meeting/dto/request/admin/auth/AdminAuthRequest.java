package com.meeting.dto.request.admin.auth;

import jakarta.validation.constraints.NotBlank;

/** 관리자 로그인 */
public final class AdminAuthRequest {

    private AdminAuthRequest() {
    }

    public record Login(@NotBlank(message = "아이디를 적어 주세요") String loginId, @NotBlank(message = "비밀번호를 적어 주세요") String password) {
    }
}
