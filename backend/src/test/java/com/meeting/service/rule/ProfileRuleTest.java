package com.meeting.service.rule;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertTrue;

import java.time.LocalDate;
import java.util.List;

import org.junit.jupiter.api.Test;

/** 프로필 점검 · 비밀번호 · 닉네임 · 키 · 나이 — shared/constants 와 같은 규칙 */
class ProfileRuleTest {

    @Test
    void 필수는_소개_20자와_사진_3장() {
        ProfileRule.Check c = ProfileRule.check("짧아요", 2, 0, false, null);
        assertFalse(c.ready());
        assertEquals(List.of("자기소개", "사진 3장"), c.required());
        assertEquals(0, c.percent());

        ProfileRule.Check ok = ProfileRule.check("여행 좋아하고 맛집 찾아다니는 걸 좋아해요 반가워요", 3, 3, true, "SERIOUS");
        assertTrue(ok.ready());
        assertEquals(100, ok.percent());
    }

    @Test
    void 권장만_빠지면_매칭은_된다() {
        ProfileRule.Check c = ProfileRule.check("여행 좋아하고 맛집 찾아다니는 걸 좋아해요 반가워요", 3, 1, false, null);
        assertTrue(c.ready());
        assertEquals(40, c.percent());
    }

    @Test
    void 비밀번호_규칙() {
        assertEquals("8~20자로 적어 주세요", ProfileRule.passwordProblem("ab12"));
        assertEquals("영문과 숫자를 함께 써 주세요", ProfileRule.passwordProblem("abcdefgh"));
        assertNull(ProfileRule.passwordProblem("meeting2027"));
    }

    @Test
    void 닉네임_키_나이() {
        assertFalse(ProfileRule.nicknameOk("a"));
        assertTrue(ProfileRule.nicknameOk("봄날"));
        assertTrue(ProfileRule.heightOk(null));
        assertFalse(ProfileRule.heightOk(230));
        LocalDate today = LocalDate.of(2027, 3, 1);
        assertTrue(ProfileRule.adult(LocalDate.of(2008, 3, 1), today));
        assertFalse(ProfileRule.adult(LocalDate.of(2008, 3, 2), today));
    }
}
