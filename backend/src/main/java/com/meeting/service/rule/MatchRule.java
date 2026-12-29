package com.meeting.service.rule;

import java.util.HashSet;
import java.util.List;
import java.util.Set;

/**
 * 매칭 순서 · 거리 표시 — shared/constants 의 matchRank · distanceLabel · SCORE_GAP_STEPS 와 같은 규칙.
 * 점수 차가 작을수록 · 겹치는 관심사가 많을수록 · 가까울수록 앞 (점수 차 1 = 관심사 2개 = 10km 무게).
 * 후보는 점수 차 단계(1 → 1.5 → 전체)로 넓힌다. DB 없이 도는 순수 계산 — MatchRuleTest.
 */
public final class MatchRule {

    public static final double[] DEFAULT_GAP_STEPS = {1, 1.5, 5};

    private MatchRule() {
    }

    public static List<String> common(List<String> a, List<String> b) {
        Set<String> set = new HashSet<>(b);
        return a.stream().filter(set::contains).toList();
    }

    /** 작을수록 앞 */
    public static double rank(Double myScore, List<String> my, Double otherScore, List<String> other, double distanceKm) {
        double gap = myScore != null && otherScore != null ? Math.abs(myScore - otherScore) : 1;
        return gap * 10 - common(my, other).size() * 5 + distanceKm;
    }

    /** 상대가 들어가는 점수 차 단계 (0 부터) — 점수가 없으면 마지막 단계 */
    public static int gapStep(Double myScore, Double otherScore, double[] steps) {
        if (myScore == null || otherScore == null) {
            return steps.length - 1;
        }
        double gap = Math.abs(myScore - otherScore);
        for (int i = 0; i < steps.length; i++) {
            if (gap <= steps[i] + 1e-9) {
                return i;
            }
        }
        return steps.length - 1;
    }

    /** 상대에게 보이는 거리 — 정확한 값 대신 구간 */
    public static String distanceLabel(double km) {
        if (km < 1) {
            return "1km 이내";
        }
        if (km < 3) {
            return "3km 이내";
        }
        if (km < 5) {
            return "5km 이내";
        }
        if (km < 10) {
            return "10km 이내";
        }
        return Math.round(km / 10) * 10 + "km 근처";
    }

    /** 두 좌표 사이 거리 (km · 하버사인) — 좌표가 없으면 큰 값 */
    public static double km(Double lat1, Double lng1, Double lat2, Double lng2) {
        if (lat1 == null || lng1 == null || lat2 == null || lng2 == null) {
            return 999;
        }
        double r = 6371;
        double dLat = Math.toRadians(lat2 - lat1);
        double dLng = Math.toRadians(lng2 - lng1);
        double a = Math.sin(dLat / 2) * Math.sin(dLat / 2)
                + Math.cos(Math.toRadians(lat1)) * Math.cos(Math.toRadians(lat2)) * Math.sin(dLng / 2) * Math.sin(dLng / 2);
        return r * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    }

    /** 평균 → 소수 1자리 */
    public static Double avg(List<Integer> scores) {
        if (scores.isEmpty()) {
            return null;
        }
        double sum = 0;
        for (int s : scores) {
            sum += s;
        }
        return Math.round(sum / scores.size() * 10) / 10.0;
    }
}
