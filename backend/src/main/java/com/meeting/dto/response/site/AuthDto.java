package com.meeting.dto.response.site;

/** 로그인 · 가입 응답 */
public final class AuthDto {

    private AuthDto() {
    }

    /** 로그인 결과 — profileReady=false 면 앱이 프로필 채우기로 안내 */
    public record Login(String accessToken, String refreshToken, MemberDto.Me me, boolean profileReady) {
    }

    public record Access(String accessToken) {
    }

    /** 휴대폰 인증 뒤 — 가입 · 비밀번호 찾기에 한 번 쓴다 (10분) */
    public record PhoneToken(String phoneToken) {
    }

    public record Available(boolean available) {
    }

    /** 가입 안 된 간편 계정 — 오류 1002 의 data (가입 화면에서 같이 보냄 · 10분) */
    public record SignupToken(String signupToken, String provider) {
    }
}
