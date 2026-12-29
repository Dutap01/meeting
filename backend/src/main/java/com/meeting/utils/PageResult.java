package com.meeting.utils;

import java.util.List;

/** 목록 응답 — ?page=0&size=20 → { items, page, size, total } */
public record PageResult<T>(List<T> items, int page, int size, long total) {

    /** page · size 를 안전한 범위로 (size 1~100) */
    public static int size(Integer size) {
        return size == null ? 20 : Math.max(1, Math.min(100, size));
    }

    public static int page(Integer page) {
        return page == null ? 0 : Math.max(0, page);
    }
}
