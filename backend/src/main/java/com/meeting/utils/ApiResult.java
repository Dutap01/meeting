package com.meeting.utils;

/**
 * 모든 API 의 응답 모양 — { errorCode, errorMessage, data }. 성공은 errorCode 0.
 * HTTP 상태는 늘 200 이고 화면은 errorCode 로 판단한다 (docs/api.md 1장).
 */
public record ApiResult<T>(int errorCode, String errorMessage, T data) {

    public static <T> ApiResult<T> ok(T data) {
        return new ApiResult<>(0, null, data);
    }

    public static ApiResult<Void> ok() {
        return new ApiResult<>(0, null, null);
    }

    public static ApiResult<Object> fail(ApiError e) {
        return new ApiResult<>(e.code(), e.message(), new Code(e.name()));
    }

    public static ApiResult<Object> fail(ApiError e, String message, Object data) {
        return new ApiResult<>(e.code(), message != null ? message : e.message(), data != null ? data : new Code(e.name()));
    }

    /** 실패 data 기본값 — 오류 이름 (앱이 세부 처리에 씀) */
    public record Code(String code) {
    }
}
