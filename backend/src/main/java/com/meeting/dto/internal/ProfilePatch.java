package com.meeting.dto.internal;

import java.math.BigDecimal;
import java.util.List;

/**
 * 프로필 고치기 — null 칸은 그대로 둔다. 선택 칸을 비우려면 빈 문자열(서비스에서 null 로 저장).
 * prompts 는 JSON 문자열로 바꿔서 넘긴다.
 */
public record ProfilePatch(String intro, List<String> interests, String job, Integer heightCm, String education, String mbti,
                           String drinking, String smoking, String religion, String lookingFor, String promptsJson,
                           String region, BigDecimal lat, BigDecimal lng) {
}
