package com.meeting.config;

import com.meeting.utils.ApiError;
import com.meeting.utils.SessionKeys;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.servlet.http.HttpSession;
import org.springframework.stereotype.Component;
import org.springframework.web.servlet.HandlerInterceptor;

/**
 * 관리자 API (/api/admin/**) — 관리자로 로그인한 세션만 (로그인 자체는 제외 · WebConfig). 막히면 errorCode 1001.
 * 역할: ADMIN = 전체 · STAFF(상담 · 신고 담당) = 보기(GET) 전부 + 신고 처리 · 운영팀 안내 + 문의 답변 + 로그아웃 (그 밖은 4003)
 */
@Component
public class AdminAuthInterceptor implements HandlerInterceptor {

    public static final String ROLE_ADMIN = "ADMIN";
    public static final String ROLE_STAFF = "STAFF";

    @Override
    public boolean preHandle(HttpServletRequest request, HttpServletResponse response, Object handler) throws Exception {
        HttpSession session = request.getSession(false);
        if (session == null || session.getAttribute(SessionKeys.ADMIN_ID) == null) {
            AppAuthInterceptor.write(response, ApiError.AUTH_REQUIRED);
            return false;
        }
        if (ROLE_STAFF.equals(session.getAttribute(SessionKeys.ADMIN_ROLE)) && !staffAllowed(request.getMethod(), request.getRequestURI())) {
            AppAuthInterceptor.write(response, ApiError.FORBIDDEN);
            return false;
        }
        return true;
    }

    static boolean staffAllowed(String method, String uri) {
        if ("GET".equals(method) || uri.equals("/api/admin/auth/logout")) {
            return true;
        }
        if ("POST".equals(method) && uri.matches("/api/admin/reports/[^/]+/(handle|ops-notice)")) {
            return true;
        }
        return "POST".equals(method) && uri.matches("/api/admin/inquiries/[^/]+/answer");
    }
}
