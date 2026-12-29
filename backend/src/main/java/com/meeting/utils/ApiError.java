package com.meeting.utils;

/**
 * 업무 오류 — 응답 errorCode 와 화면 문장. 번호 뜻은 docs/api.md 1장 「오류 코드」 와 같다.
 * 같은 번호를 여러 이름이 쓸 수 있다 (앱은 번호로 처리 방향을 정하고 문장은 그대로 보여 준다).
 */
public enum ApiError {
    BAD_REQUEST(4000, "입력값을 확인해 주세요"),
    AUTH_REQUIRED(1001, "다시 로그인해 주세요"),
    SOCIAL_NOT_JOINED(1002, "가입하지 않은 계정이에요 — 회원가입을 이어서 해 주세요"),
    NICKNAME_TAKEN(1003, "이미 쓰는 닉네임이에요"),
    LOGIN_FAILED(1004, "아이디 또는 비밀번호가 맞지 않아요"),
    PASSWORD_RULE(1004, "비밀번호는 8~20자, 영문과 숫자를 함께 써 주세요"),
    PASSWORD_WRONG(1004, "지금 비밀번호가 맞지 않아요"),
    PASSWORD_SAME(1004, "지금과 다른 비밀번호를 써 주세요"),
    PHONE_VERIFY_FAILED(1005, "인증번호가 맞지 않거나 시간이 지났어요"),
    PHONE_TOO_MANY(1005, "인증 요청이 너무 많아요 — 잠시 뒤에 다시 해 주세요"),
    SIGNUP_UNDERAGE(1006, "만 19세 이상만 가입할 수 있어요"),
    SIGNUP_REJOIN_LIMIT(1006, "탈퇴 후 30일 동안은 다시 가입할 수 없어요"),
    SIGNUP_PHONE_USED(1006, "이 휴대폰 번호로 가입한 계정이 있어요"),
    SIGNUP_BANNED(1006, "운영 정책 위반으로 영구 정지된 번호예요 — 이 번호로는 다시 가입할 수 없어요"),
    LOGIN_ID_TAKEN(1007, "이미 쓰는 아이디예요"),
    NOT_ID_ACCOUNT(1008, "간편 로그인 계정은 비밀번호가 없어요"),
    NEED_PROFILE(2001, "사진 3장과 자기소개를 채우면 매칭이 시작돼요"),
    IN_REVIEW(2002, "첫인상 평가 중이에요 — 끝나면 매칭이 열려요"),
    NO_QUOTA(2003, "오늘 쓸 수 있는 개수를 다 썼어요 — 충전하거나 내일 다시 와 주세요"),
    ALREADY_REQUESTED(2004, "이미 좋아요를 보냈어요"),
    TARGET_UNAVAILABLE(2005, "지금은 만날 수 없는 회원이에요"),
    RECEIPT_INVALID(2006, "결제를 확인하지 못했어요"),
    PHOTO_LIMIT(2007, "사진은 3~6장이에요"),
    FILE_INVALID(2008, "올릴 수 없는 파일이에요 (형식 · 용량)"),
    BLOCKED_WORD(3001, "연락처 · 계좌 · 외부 메신저 · 금지어는 보낼 수 없어요"),
    ROOM_CLOSED(3002, "끝난 대화방이에요"),
    FORBIDDEN(4003, "권한이 없어요"),
    NOT_FOUND(4004, "찾을 수 없어요"),
    BANNED(4007, "영구 정지된 계정이에요 — 이의가 있으면 고객센터 메일로 알려 주세요"),
    SUSPENDED(4005, "이용이 정지된 계정이에요 — 고객센터로 문의해 주세요"),
    ADMIN_LOCKED(4006, "비밀번호를 여러 번 틀려 잠시 잠겼어요 — 10분 뒤에 다시 해 주세요"),
    SERVER(9000, "잠시 뒤에 다시 시도해 주세요");

    private final int code;
    private final String message;

    ApiError(int code, String message) {
        this.code = code;
        this.message = message;
    }

    public int code() {
        return code;
    }

    public String message() {
        return message;
    }
}
