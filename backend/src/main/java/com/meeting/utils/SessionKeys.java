package com.meeting.utils;

/** 세션 · 요청 속성 이름 — 관리자는 세션, 앱은 토큰(AppAuthInterceptor 가 요청 속성에 회원 id) */
public final class SessionKeys {

    public static final String ADMIN_ID = "meeting.adminId";
    public static final String ADMIN_ROLE = "meeting.adminRole";
    public static final String ADMIN_NAME = "meeting.adminName";
    /** 앱 요청 속성 — 로그인한 회원 id */
    public static final String MEMBER_ID = "meeting.memberId";

    private SessionKeys() {
    }
}
