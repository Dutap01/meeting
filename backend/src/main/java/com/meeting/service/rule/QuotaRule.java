package com.meeting.service.rule;

import java.time.LocalDate;

/**
 * 사용량 — 매일 무료분(좋아요 · 랜덤)을 먼저 쓰고, 다 쓰면 산 하트 · 랜덤 연결을 쓴다. 날이 바뀌면 무료분을 다시 채운다.
 * DB 없이 도는 순수 계산 — QuotaRuleTest. 지갑 한 줄(WALLETS)을 이 모양으로 읽고 결과를 다시 저장한다.
 */
public final class QuotaRule {

    /** 지갑 상태 */
    public record Wallet(LocalDate freeDate, int freeLikesUsed, int freeRandomUsed, int hearts, int tickets) {
    }

    /** 앱에 주는 남은 양 — likesLeft = 남은 무료 + 하트 */
    public record Quota(int freeLikes, int hearts, int likesLeft, int freeRandom, int tickets, int randomLeft) {
    }

    private QuotaRule() {
    }

    /** 오늘 기준으로 무료분을 다시 맞춘 지갑 */
    public static Wallet roll(Wallet w, LocalDate today) {
        if (today.equals(w.freeDate())) {
            return w;
        }
        return new Wallet(today, 0, 0, w.hearts(), w.tickets());
    }

    public static Quota quota(Wallet w, LocalDate today, int freeLikes, int freeRandom) {
        Wallet r = roll(w, today);
        int fl = Math.max(0, freeLikes - r.freeLikesUsed());
        int fr = Math.max(0, freeRandom - r.freeRandomUsed());
        return new Quota(fl, r.hearts(), fl + r.hearts(), fr, r.tickets(), fr + r.tickets());
    }

    /** 좋아요 1번 — 쓸 게 없으면 null */
    public static Wallet spendLike(Wallet w, LocalDate today, int freeLikes) {
        Wallet r = roll(w, today);
        if (r.freeLikesUsed() < freeLikes) {
            return new Wallet(today, r.freeLikesUsed() + 1, r.freeRandomUsed(), r.hearts(), r.tickets());
        }
        if (r.hearts() > 0) {
            return new Wallet(today, r.freeLikesUsed(), r.freeRandomUsed(), r.hearts() - 1, r.tickets());
        }
        return null;
    }

    /** 랜덤 연결 1번 — 쓸 게 없으면 null */
    public static Wallet spendRandom(Wallet w, LocalDate today, int freeRandom) {
        Wallet r = roll(w, today);
        if (r.freeRandomUsed() < freeRandom) {
            return new Wallet(today, r.freeLikesUsed(), r.freeRandomUsed() + 1, r.hearts(), r.tickets());
        }
        if (r.tickets() > 0) {
            return new Wallet(today, r.freeLikesUsed(), r.freeRandomUsed(), r.hearts(), r.tickets() - 1);
        }
        return null;
    }

    /** 충전 — kind 는 hearts · random */
    public static Wallet add(Wallet w, LocalDate today, String kind, int amount) {
        Wallet r = roll(w, today);
        return "random".equals(kind)
                ? new Wallet(today, r.freeLikesUsed(), r.freeRandomUsed(), r.hearts(), r.tickets() + amount)
                : new Wallet(today, r.freeLikesUsed(), r.freeRandomUsed(), r.hearts() + amount, r.tickets());
    }
}
