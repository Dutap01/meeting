package com.meeting.service.rule;

import java.time.LocalDate;
import java.time.Period;
import java.util.ArrayList;
import java.util.List;

/**
 * 프로필 · 가입 규칙 — shared/constants 의 profileCheck · passwordProblem · HEIGHT_RANGE 와 같다.
 * 필수: 자기소개 20자 · 사진 3장 (안 채우면 매칭 불가). 권장: 관심사 3개 · 질문 답변 · 원하는 만남.
 * DB 없이 도는 순수 계산 — ProfileRuleTest.
 */
public final class ProfileRule {

    public static final int INTRO_MIN = 20;
    public static final int PHOTO_MIN = 3;
    public static final int PHOTO_MAX = 6;
    public static final int HEIGHT_MIN = 140;
    public static final int HEIGHT_MAX = 210;
    public static final int AGE_MIN = 19;

    /** ready=false 면 매칭 불가. required = 빠진 필수, missing = 권장까지 */
    public record Check(boolean ready, List<String> required, List<String> missing, int percent) {
    }

    private ProfileRule() {
    }

    public static Check check(String intro, int photoCount, int interestCount, boolean hasPromptAnswer, String lookingFor) {
        boolean introOk = intro != null && intro.trim().length() >= INTRO_MIN;
        boolean photoOk = photoCount >= PHOTO_MIN;
        List<String> missing = new ArrayList<>();
        if (!introOk) {
            missing.add("자기소개");
        }
        if (!photoOk) {
            missing.add("사진 3장");
        }
        if (interestCount < 3) {
            missing.add("관심사 3개");
        }
        if (!hasPromptAnswer) {
            missing.add("질문 답변");
        }
        if (lookingFor == null || lookingFor.isBlank()) {
            missing.add("원하는 만남");
        }
        List<String> required = missing.stream().filter(x -> x.equals("자기소개") || x.equals("사진 3장")).toList();
        int percent = Math.round((5 - missing.size()) * 100f / 5);
        return new Check(introOk && photoOk, required, List.copyOf(missing), percent);
    }

    /** 비밀번호 규칙 — 문제가 없으면 null */
    public static String passwordProblem(String pw) {
        if (pw == null || pw.length() < 8 || pw.length() > 20) {
            return "8~20자로 적어 주세요";
        }
        if (!pw.matches(".*[A-Za-z].*") || !pw.matches(".*[0-9].*")) {
            return "영문과 숫자를 함께 써 주세요";
        }
        return null;
    }

    /** 닉네임 2~10자 · 공백만 안 됨 */
    public static boolean nicknameOk(String nick) {
        return nick != null && nick.trim().length() >= 2 && nick.trim().length() <= 10;
    }

    public static boolean heightOk(Integer cm) {
        return cm == null || (cm >= HEIGHT_MIN && cm <= HEIGHT_MAX);
    }

    /** 만 나이 */
    public static int age(LocalDate birth, LocalDate today) {
        return Period.between(birth, today).getYears();
    }

    public static boolean adult(LocalDate birth, LocalDate today) {
        return age(birth, today) >= AGE_MIN;
    }
}
