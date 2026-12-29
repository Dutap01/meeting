package com.meeting.dto.request.admin.setting;

import java.util.List;
import java.util.Map;

import jakarta.validation.Valid;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

/** 요금 설정 · 금지어 설정 · 운영 설정 */
public final class AdminSettingRequest {

    private AdminSettingRequest() {
    }

    public record Free(@Min(0) @Max(100) int likes, @Min(0) @Max(100) int random) {
    }

    public record Pack(@NotBlank @Pattern(regexp = "[A-Za-z0-9_]{1,20}") String id,
                       @NotBlank @Pattern(regexp = "hearts|random") String kind,
                       @Min(1) @Max(1000) int amount,
                       @Min(0) @Max(1_000_000) int price,
                       @Size(max = 20) String tag,
                       boolean active) {
    }

    public record Pricing(@NotNull @Valid Free free, @NotNull @Size(max = 30) List<@Valid Pack> packs) {
    }

    /** rules: 규칙 id → 켜짐 */
    /** 규칙 한 줄 — id 가 기본 규칙 이름이면 기본 규칙, 비었으면 새로 더한 규칙. 목록에 없는 규칙은 지운 것(IS_ACTIVE=0) */
    public record Rule(@Size(max = 36) String id,
                       @NotBlank @Size(max = 20) String label,
                       @Pattern(regexp = "WORDS|PATTERN") String kind,
                       @Size(max = 30) List<@NotBlank @Size(max = 40) String> values,
                       @Size(max = 200) String pattern,
                       boolean on) {
    }

    public record Filter(@NotNull @Size(max = 50) List<@Valid Rule> rules,
                         @NotNull @Size(max = 300) List<@NotBlank @Size(max = 40) String> words,
                         @NotBlank @Pattern(regexp = "BLOCK|MASK") String action) {
    }

    public record FilterTest(@NotBlank @Size(max = 1000) String text) {
    }

    public record Settings(@Min(1) @Max(200) int maxDistanceKm,
                           @Min(1) @Max(500) int autoExpandKm,
                           @Min(19) @Max(60) int ageMin,
                           @Min(12) @Max(168) int reviewHours,
                           @Min(1) @Max(100) int reviewMinCount,
                           @NotBlank @Pattern(regexp = "\\d+(\\.\\d+)?(,\\d+(\\.\\d+)?){0,4}", message = "예) 1,1.5,5") String scoreGapSteps,
                           @NotBlank @Pattern(regexp = "\\d+\\.\\d+\\.\\d+") String minVersion,
                           @Min(0) @Max(20) Integer autoBanReports) {
    }
}
