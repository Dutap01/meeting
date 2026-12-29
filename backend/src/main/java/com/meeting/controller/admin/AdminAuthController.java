package com.meeting.controller.admin;

import java.util.Map;

import com.meeting.dto.request.admin.auth.AdminAuthRequest;
import com.meeting.service.admin.AdminAuthService;
import com.meeting.utils.ApiResult;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/** 관리자 로그인 · 나 · 로그아웃 (W-01) */
@RestController
@RequestMapping("/api/admin/auth")
@RequiredArgsConstructor
public class AdminAuthController {

    private final AdminAuthService adminAuthService;

    @PostMapping("/login")
    public ApiResult<Map<String, String>> login(@Valid @RequestBody AdminAuthRequest.Login req, HttpServletRequest http) {
        return ApiResult.ok(adminAuthService.login(req, http));
    }

    @GetMapping("/me")
    public ApiResult<Map<String, String>> me(HttpServletRequest http) {
        return ApiResult.ok(adminAuthService.me(http.getSession(false)));
    }

    @PostMapping("/logout")
    public ApiResult<Void> logout(HttpServletRequest http) {
        adminAuthService.logout(http);
        return ApiResult.ok();
    }
}
