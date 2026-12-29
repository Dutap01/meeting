package com.meeting.config;

import java.nio.charset.StandardCharsets;

import com.meeting.repository.MemberRepository;
import com.meeting.service.TokenService;
import com.meeting.utils.ApiError;
import com.meeting.utils.SessionKeys;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import lombok.RequiredArgsConstructor;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Component;
import org.springframework.web.servlet.HandlerInterceptor;

/**
 * 앱 API (/api/app/**) — Authorization: Bearer 접근 토큰 → 요청 속성 SessionKeys.MEMBER_ID.
 * 로그인 · 가입 · 설정값은 제외(WebConfig). 막히면 HTTP 200 + errorCode 1001.
 * 정지 회원(SUSPENDED)은 내 정보 보기 · 고객센터만 — 그 밖은 4005. 영구 정지 · 탈퇴는 토큰을 지우므로 1001.
 */
@Component
@RequiredArgsConstructor
public class AppAuthInterceptor implements HandlerInterceptor {

    private final TokenService tokenService;
    private final MemberRepository memberRepository;

    @Override
    public boolean preHandle(HttpServletRequest request, HttpServletResponse response, Object handler) throws Exception {
        String memberId = tokenService.accessMember(request.getHeader("Authorization"));
        if (memberId == null) {
            write(response, ApiError.AUTH_REQUIRED);
            return false;
        }
        String status = memberRepository.status(memberId);
        if ("BANNED".equals(status)) {
            write(response, ApiError.BANNED);
            return false;
        }
        if (status == null || "WITHDRAWN".equals(status)) {
            write(response, ApiError.AUTH_REQUIRED);
            return false;
        }
        if ("SUSPENDED".equals(status) && !suspendedAllowed(request.getMethod(), request.getRequestURI())) {
            write(response, ApiError.SUSPENDED);
            return false;
        }
        request.setAttribute(SessionKeys.MEMBER_ID, memberId);
        return true;
    }

    static boolean suspendedAllowed(String method, String uri) {
        if ("GET".equals(method) && uri.equals("/api/app/me")) {
            return true;
        }
        return uri.startsWith("/api/app/notices") || uri.startsWith("/api/app/faqs") || uri.startsWith("/api/app/inquiries");
    }

    static void write(HttpServletResponse response, ApiError error) throws Exception {
        response.setStatus(HttpServletResponse.SC_OK);
        response.setContentType(MediaType.APPLICATION_JSON_VALUE);
        response.setCharacterEncoding(StandardCharsets.UTF_8.name());
        response.getWriter().write("{\"errorCode\":" + error.code() + ",\"errorMessage\":\"" + error.message() + "\",\"data\":{\"code\":\"" + error.name() + "\"}}");
    }
}
