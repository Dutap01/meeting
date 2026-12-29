package com.meeting.utils;

import lombok.Getter;

/** 업무 오류 — 서비스에서 던지면 DomainExceptionAdvice 가 { errorCode, errorMessage, data } 로 바꾼다 */
@Getter
public class DomainException extends RuntimeException {

    private final ApiError error;
    /** 화면에 더 줄 값 (예: 가입 안 된 간편 계정의 signupToken) */
    private final transient Object data;

    public DomainException(ApiError error) {
        this(error, null, null);
    }

    public DomainException(ApiError error, String message, Object data) {
        super(message != null ? message : error.message());
        this.error = error;
        this.data = data;
    }
}
