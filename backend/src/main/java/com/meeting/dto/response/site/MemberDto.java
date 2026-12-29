package com.meeting.dto.response.site;

import java.util.List;

import com.meeting.service.rule.ProfileRule;

/**
 * 회원 응답 — 다른 회원(Profile)에게는 점수 · 상태 · 접속 · 정확 위치 · 생일 · 로그인 수단을 주지 않는다.
 * 내 정보(Me)에만 점수 · 평가 상태 · 알림 설정 · 프로필 점검이 있다.
 */
public final class MemberDto {

    private MemberDto() {
    }

    public record Photo(String id, String url, int order) {
    }

    public record Prompt(String q, String a) {
    }

    public record Verified(boolean phone, boolean photo) {
    }

    /** 다른 회원 — 거리는 구간 문장, commonInterests 는 나와 겹치는 관심사 */
    public record Profile(String id, String nickname, String gender, int age, String region, String distance, String intro,
                          List<String> interests, List<Photo> photos, String job, Integer heightCm, String education, String mbti,
                          String drinking, String smoking, String religion, String lookingFor, List<Prompt> prompts,
                          Verified verified, List<String> commonInterests) {
    }

    /** 첫인상 평가 상태 */
    public record Review(boolean inReview, String reviewUntil, int count, Double score) {
    }

    public record Notify(boolean message, boolean match, boolean preview) {
    }

    /** 내 정보 */
    public record Me(String id, String nickname, String gender, int age, String birth, String region, String intro,
                     List<String> interests, List<Photo> photos, String job, Integer heightCm, String education, String mbti,
                     String drinking, String smoking, String religion, String lookingFor, List<Prompt> prompts, Verified verified,
                     String status, String suspendedUntil, String joinedAt, List<String> providers,
                     ProfileRule.Check profileCheck, Review review, Notify alerts) {
    }
}
