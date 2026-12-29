package com.meeting.utils;

import jakarta.servlet.http.HttpServletRequest;

/** 관리자 조치 기록(ADMIN_AUDIT)의 행동 이름 · 접속 IP */
public final class Audit {

    public static final String LOGIN = "LOGIN";
    public static final String LOGIN_FAIL = "LOGIN_FAIL";
    public static final String MEMBER_VIEW = "MEMBER_VIEW";
    public static final String MEMBER_STATUS = "MEMBER_STATUS";
    public static final String REPORT_VIEW = "REPORT_VIEW";       // 근거 대화 열람
    public static final String REPORT_HANDLE = "REPORT_HANDLE";
    public static final String REPORT_OPS_NOTICE = "REPORT_OPS_NOTICE"; // 운영팀 안내 보냄
    public static final String ROOM_CLOSE = "ROOM_CLOSE";
    public static final String EVENT_SAVE = "EVENT_SAVE";
    public static final String EVENT_DELETE = "EVENT_DELETE";
    public static final String PRICING_SAVE = "PRICING_SAVE";
    public static final String FILTER_SAVE = "FILTER_SAVE";
    public static final String SETTINGS_SAVE = "SETTINGS_SAVE";
    public static final String NOTICE_SAVE = "NOTICE_SAVE";
    public static final String NOTICE_DELETE = "NOTICE_DELETE";
    public static final String INQUIRY_ANSWER = "INQUIRY_ANSWER";

    private Audit() {
    }

    /** 프록시 뒤 원래 IP (X-Forwarded-For 첫 값) */
    public static String ip(HttpServletRequest req) {
        String f = req.getHeader("X-Forwarded-For");
        if (f != null && !f.isBlank()) {
            return f.split(",")[0].trim();
        }
        return req.getRemoteAddr();
    }
}
