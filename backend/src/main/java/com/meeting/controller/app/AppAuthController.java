package com.meeting.controller.app;

import com.meeting.dto.request.site.AuthRequest;
import com.meeting.dto.response.site.AuthDto;
import com.meeting.service.AuthService;
import com.meeting.service.PhoneService;
import com.meeting.service.TokenService;
import com.meeting.utils.ApiError;
import com.meeting.utils.ApiResult;
import com.meeting.utils.DomainException;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

/** 앱 로그인 · 가입 · 휴대폰 인증 · 비밀번호 찾기 (docs/api.md 3-1) — 로그인 없이 연다 (로그아웃만 토큰 필요) */
@RestController
@RequestMapping("/api/app/auth")
@RequiredArgsConstructor
public class AppAuthController {

    private final AuthService authService;
    private final PhoneService phoneService;
    private final TokenService tokenService;

    @PostMapping("/login")
    public ApiResult<AuthDto.Login> login(@Valid @RequestBody AuthRequest.Login req) {
        return ApiResult.ok(authService.login(req));
    }

    @PostMapping("/social")
    public ApiResult<AuthDto.Login> social(@Valid @RequestBody AuthRequest.Social req) {
        return ApiResult.ok(authService.social(req));
    }

    @PostMapping("/refresh")
    public ApiResult<AuthDto.Access> refresh(@Valid @RequestBody AuthRequest.Refresh req) {
        return ApiResult.ok(authService.refresh(req.refreshToken()));
    }

    @PostMapping("/phone/send")
    public ApiResult<Void> phoneSend(@Valid @RequestBody AuthRequest.PhoneSend req) {
        phoneService.send(req.phone());
        return ApiResult.ok();
    }

    @PostMapping("/phone/verify")
    public ApiResult<AuthDto.PhoneToken> phoneVerify(@Valid @RequestBody AuthRequest.PhoneVerify req) {
        return ApiResult.ok(new AuthDto.PhoneToken(phoneService.verify(req.phone(), req.code())));
    }

    @GetMapping("/nickname")
    public ApiResult<AuthDto.Available> nickname(@RequestParam String value) {
        return ApiResult.ok(authService.nickname(value));
    }

    @PostMapping("/signup")
    public ApiResult<AuthDto.Login> signup(@Valid @RequestBody AuthRequest.Signup req) {
        return ApiResult.ok(authService.signup(req));
    }

    @PostMapping("/password/reset")
    public ApiResult<Void> resetPassword(@Valid @RequestBody AuthRequest.PasswordReset req) {
        authService.resetPassword(req);
        return ApiResult.ok();
    }

    @PostMapping("/logout")
    public ApiResult<Void> logout(@RequestHeader(value = "Authorization", required = false) String authorization) {
        String me = tokenService.accessMember(authorization);
        if (me == null) {
            throw new DomainException(ApiError.AUTH_REQUIRED);
        }
        authService.logout(authorization, me);
        return ApiResult.ok();
    }
}
