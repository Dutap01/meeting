package com.meeting.config;

import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

import org.junit.jupiter.api.Test;

/** 접근 규칙 — 정지 회원이 쓸 수 있는 앱 API · 상담 직원(STAFF)이 쓸 수 있는 관리자 API */
class AccessRuleTest {

    @Test
    void 정지_회원은_내_정보와_고객센터만() {
        assertTrue(AppAuthInterceptor.suspendedAllowed("GET", "/api/app/me"));
        assertTrue(AppAuthInterceptor.suspendedAllowed("POST", "/api/app/inquiries"));
        assertFalse(AppAuthInterceptor.suspendedAllowed("PATCH", "/api/app/me/profile"));
        assertFalse(AppAuthInterceptor.suspendedAllowed("POST", "/api/app/likes"));
    }

    @Test
    void 직원은_보기_신고처리_문의답변만() {
        assertTrue(AdminAuthInterceptor.staffAllowed("GET", "/api/admin/members"));
        assertTrue(AdminAuthInterceptor.staffAllowed("POST", "/api/admin/reports/abc/handle"));
        assertTrue(AdminAuthInterceptor.staffAllowed("POST", "/api/admin/reports/abc/ops-notice"));
        assertTrue(AdminAuthInterceptor.staffAllowed("POST", "/api/admin/inquiries/abc/answer"));
        assertFalse(AdminAuthInterceptor.staffAllowed("PUT", "/api/admin/pricing"));
        assertFalse(AdminAuthInterceptor.staffAllowed("POST", "/api/admin/members/abc/status"));
    }
}
