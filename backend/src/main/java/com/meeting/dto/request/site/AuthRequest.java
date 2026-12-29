package com.meeting.dto.request.site;

import java.time.LocalDate;

import jakarta.validation.Valid;
import jakarta.validation.constraints.AssertTrue;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

/** 로그인 · 가입 · 비밀번호 요청 */
public final class AuthRequest {

    private AuthRequest() {
    }

    public record Login(@NotBlank(message = "아이디를 적어 주세요") String loginId,
                        @NotBlank(message = "비밀번호를 적어 주세요") String password) {
    }

    public record Social(@NotBlank @Pattern(regexp = "KAKAO|NAVER|GOOGLE|APPLE", message = "지원하지 않는 로그인이에요") String provider,
                         @NotBlank String code) {
    }

    public record Refresh(@NotBlank String refreshToken) {
    }

    public record PhoneSend(@NotBlank @Pattern(regexp = "01[016789]-?\\d{3,4}-?\\d{4}", message = "휴대폰 번호를 확인해 주세요") String phone) {
    }

    public record PhoneVerify(@NotBlank String phone, @NotBlank @Pattern(regexp = "\\d{6}", message = "인증번호 6자리를 적어 주세요") String code) {
    }

    public record Agree(@AssertTrue(message = "이용약관에 동의해 주세요") boolean terms,
                        @AssertTrue(message = "개인정보 처리에 동의해 주세요") boolean privacy,
                        @AssertTrue(message = "위치 정보 이용에 동의해 주세요") boolean location,
                        boolean marketing) {
    }

    /** 가입 — ID 면 loginId · password, 간편이면 signupToken. 휴대폰 인증(phoneToken)은 모두 필수 */
    public record Signup(@NotBlank @Pattern(regexp = "ID|KAKAO|NAVER|GOOGLE|APPLE") String provider,
                         @Pattern(regexp = "[a-z0-9_]{4,20}", message = "아이디는 영문 소문자 · 숫자 4~20자예요") String loginId,
                         String password,
                         String signupToken,
                         @NotBlank(message = "휴대폰 인증을 해 주세요") String phoneToken,
                         @NotNull @Valid Agree agree,
                         @NotBlank @Size(min = 2, max = 10, message = "닉네임은 2~10자예요") String nickname,
                         @NotBlank @Pattern(regexp = "M|F") String gender,
                         @NotNull(message = "생년월일을 적어 주세요") LocalDate birth) {
    }

    public record PasswordReset(@NotBlank String loginId, @NotBlank String phoneToken, @NotBlank String newPassword) {
    }

    public record PasswordChange(@NotBlank(message = "지금 비밀번호를 적어 주세요") String current, @NotBlank String next) {
    }

    public record Withdraw(@Size(max = 200) String reason) {
    }
}
