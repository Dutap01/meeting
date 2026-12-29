package com.meeting.utils;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.OffsetDateTime;
import java.time.ZoneId;

/** 한국 시각 — DB 는 한국 시각(LocalDateTime)으로 저장하고 응답은 +09:00 을 붙인 ISO 문자열 */
public final class Times {

    public static final ZoneId SEOUL = ZoneId.of("Asia/Seoul");

    private Times() {
    }

    public static LocalDateTime now() {
        return LocalDateTime.now(SEOUL);
    }

    public static LocalDate today() {
        return LocalDate.now(SEOUL);
    }

    /** 응답용 — null 이면 null */
    public static String iso(LocalDateTime t) {
        return t == null ? null : t.atZone(SEOUL).toOffsetDateTime().toString();
    }

    public static LocalDateTime parse(String iso) {
        return iso == null || iso.isBlank() ? null : OffsetDateTime.parse(iso).atZoneSameInstant(SEOUL).toLocalDateTime();
    }
}
