package com.meeting.config;

import com.meeting.utils.ApiError;
import com.meeting.utils.ApiResult;
import com.meeting.utils.DomainException;
import lombok.extern.slf4j.Slf4j;
import org.springframework.core.Ordered;
import org.springframework.core.annotation.Order;
import org.springframework.http.converter.HttpMessageNotReadableException;
import org.springframework.validation.FieldError;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.multipart.MaxUploadSizeExceededException;

/**
 * 예외 → { errorCode, errorMessage, data } (HTTP 200). 업무 오류는 그 번호, 입력 검사는 4000, 나머지는 9000 (서버 기록만 남김)
 */
@Slf4j
@Order(Ordered.HIGHEST_PRECEDENCE)
@RestControllerAdvice
public class DomainExceptionAdvice {

    @ExceptionHandler(DomainException.class)
    public ApiResult<Object> domain(DomainException e) {
        return ApiResult.fail(e.getError(), e.getMessage(), e.getData());
    }

    @ExceptionHandler(MethodArgumentNotValidException.class)
    public ApiResult<Object> invalid(MethodArgumentNotValidException e) {
        FieldError f = e.getBindingResult().getFieldError();
        String msg = f != null && f.getDefaultMessage() != null ? f.getDefaultMessage() : ApiError.BAD_REQUEST.message();
        return ApiResult.fail(ApiError.BAD_REQUEST, msg, f != null ? new Field(f.getField()) : null);
    }

    @ExceptionHandler(HttpMessageNotReadableException.class)
    public ApiResult<Object> unreadable(HttpMessageNotReadableException e) {
        return ApiResult.fail(ApiError.BAD_REQUEST);
    }

    @ExceptionHandler(MaxUploadSizeExceededException.class)
    public ApiResult<Object> tooBig(MaxUploadSizeExceededException e) {
        return ApiResult.fail(ApiError.FILE_INVALID);
    }

    @ExceptionHandler(Exception.class)
    public ApiResult<Object> unknown(Exception e) {
        log.error("처리하지 못한 오류", e);
        return ApiResult.fail(ApiError.SERVER);
    }

    /** 입력 검사에 걸린 칸 이름 */
    public record Field(String field) {
    }
}
