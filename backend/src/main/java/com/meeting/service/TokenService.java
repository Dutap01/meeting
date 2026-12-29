package com.meeting.service;

import com.meeting.config.AppProperties;
import com.meeting.repository.AuthRepository;
import com.meeting.utils.Hashes;
import com.meeting.utils.Times;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

/**
 * 앱 토큰 — 무작위 문자열을 주고 DB 에는 SHA-256 만 저장한다 (DB 가 새도 토큰을 못 쓴다).
 * 접근 토큰 60분 · 갱신 토큰 30일. 로그아웃 · 비밀번호 변경 · 정지 · 탈퇴 때 지운다.
 */
@Service
@RequiredArgsConstructor
public class TokenService {

    public static final String ACCESS = "ACCESS";
    public static final String REFRESH = "REFRESH";

    private final AuthRepository authRepository;
    private final AppProperties props;

    public record Pair(String access, String refresh) {
    }

    public Pair issue(String memberId) {
        return new Pair(newAccess(memberId), newToken(memberId, REFRESH));
    }

    public String newAccess(String memberId) {
        return newToken(memberId, ACCESS);
    }

    private String newToken(String memberId, String kind) {
        String raw = Hashes.randomToken();
        authRepository.insertToken(Hashes.sha256(raw), memberId,
                kind, ACCESS.equals(kind) ? Times.now().plusMinutes(props.token().accessMinutes()) : Times.now().plusDays(props.token().refreshDays()));
        return raw;
    }

    /** "Bearer xxx" → 회원 id (없거나 만료면 null) */
    public String accessMember(String header) {
        String raw = bearer(header);
        return raw == null ? null : authRepository.tokenMember(Hashes.sha256(raw), ACCESS);
    }

    public String refreshMember(String refreshToken) {
        return refreshToken == null ? null : authRepository.tokenMember(Hashes.sha256(refreshToken), REFRESH);
    }

    public void revoke(String header) {
        String raw = bearer(header);
        if (raw != null) {
            authRepository.deleteToken(Hashes.sha256(raw));
        }
    }

    public void revokeRefresh(String refreshToken) {
        if (refreshToken != null) {
            authRepository.deleteToken(Hashes.sha256(refreshToken));
        }
    }

    public void revokeAll(String memberId) {
        authRepository.deleteMemberTokens(memberId);
    }

    private static String bearer(String header) {
        if (header == null || !header.startsWith("Bearer ")) {
            return null;
        }
        String raw = header.substring(7).trim();
        return raw.isEmpty() ? null : raw;
    }
}
