package com.meeting.service.rule;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNull;

import java.time.LocalDate;

import org.junit.jupiter.api.Test;

/** 사용량 — 무료 먼저 · 산 개수 · 날 바뀌면 무료 다시 · 충전 */
class QuotaRuleTest {

    private static final LocalDate D1 = LocalDate.of(2027, 1, 10);

    @Test
    void 무료를_먼저_쓰고_다_쓰면_하트() {
        QuotaRule.Wallet w = new QuotaRule.Wallet(D1, 4, 0, 2, 0);
        w = QuotaRule.spendLike(w, D1, 5);
        assertEquals(5, w.freeLikesUsed());
        assertEquals(2, w.hearts());
        w = QuotaRule.spendLike(w, D1, 5);
        assertEquals(1, w.hearts());
        w = QuotaRule.spendLike(QuotaRule.spendLike(w, D1, 5), D1, 5);
        assertNull(w);
    }

    @Test
    void 날이_바뀌면_무료분_다시() {
        QuotaRule.Wallet w = new QuotaRule.Wallet(D1, 5, 3, 0, 0);
        QuotaRule.Quota q = QuotaRule.quota(w, D1.plusDays(1), 5, 3);
        assertEquals(5, q.likesLeft());
        assertEquals(3, q.randomLeft());
    }

    @Test
    void 랜덤과_충전() {
        QuotaRule.Wallet w = new QuotaRule.Wallet(D1, 0, 3, 0, 0);
        assertNull(QuotaRule.spendRandom(w, D1, 3));
        w = QuotaRule.add(w, D1, "random", 10);
        assertEquals(10, w.tickets());
        assertEquals(9, QuotaRule.spendRandom(w, D1, 3).tickets());
        assertEquals(30, QuotaRule.add(w, D1, "hearts", 30).hearts());
    }
}
