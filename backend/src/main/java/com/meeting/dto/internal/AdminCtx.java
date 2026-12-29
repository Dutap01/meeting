package com.meeting.dto.internal;

import com.meeting.utils.Audit;
import com.meeting.utils.SessionKeys;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpSession;

/** 지금 요청한 관리자 — 조치 기록(누가 · 어디서)에 쓴다. AdminAuthInterceptor 를 지난 요청에서만 만든다 */
public record AdminCtx(String id, String name, String role, String ip) {

    public static AdminCtx of(HttpServletRequest req) {
        HttpSession s = req.getSession(false);
        return new AdminCtx((String) s.getAttribute(SessionKeys.ADMIN_ID), (String) s.getAttribute(SessionKeys.ADMIN_NAME),
                (String) s.getAttribute(SessionKeys.ADMIN_ROLE), Audit.ip(req));
    }
}
