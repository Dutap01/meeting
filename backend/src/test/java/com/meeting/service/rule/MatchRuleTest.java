package com.meeting.service.rule;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertTrue;

import java.util.List;

import org.junit.jupiter.api.Test;

/** 매칭 순서 · 점수 차 단계 · 거리 구간 · 평균 */
class MatchRuleTest {

    @Test
    void 점수가_가깝고_관심사가_겹치고_가까울수록_앞() {
        List<String> my = List.of("travel", "food", "movie");
        double close = MatchRule.rank(3.8, my, 3.6, List.of("travel", "food"), 2);
        double far = MatchRule.rank(3.8, my, 2.0, List.of("game"), 30);
        assertTrue(close < far);
    }

    @Test
    void 점수_차_단계() {
        double[] steps = MatchRule.DEFAULT_GAP_STEPS;
        assertEquals(0, MatchRule.gapStep(3.8, 3.0, steps));
        assertEquals(1, MatchRule.gapStep(3.8, 2.5, steps));
        assertEquals(2, MatchRule.gapStep(3.8, 1.0, steps));
        assertEquals(2, MatchRule.gapStep(null, 3.0, steps));
    }

    @Test
    void 거리는_구간으로만() {
        assertEquals("1km 이내", MatchRule.distanceLabel(0.4));
        assertEquals("5km 이내", MatchRule.distanceLabel(4.2));
        assertEquals("20km 근처", MatchRule.distanceLabel(17));
    }

    @Test
    void 좌표_거리() {
        double km = MatchRule.km(37.5563, 126.9236, 37.5665, 126.9780); // 홍대입구 ~ 시청
        assertTrue(km > 4 && km < 6);
        assertEquals(999, MatchRule.km(null, 1.0, 1.0, 1.0));
    }

    @Test
    void 평균은_소수_한자리() {
        assertEquals(3.7, MatchRule.avg(List.of(3, 4, 4)));
        assertNull(MatchRule.avg(List.of()));
    }
}
