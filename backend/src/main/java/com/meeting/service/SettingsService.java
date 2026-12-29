package com.meeting.service;

import java.util.Arrays;
import java.util.Map;
import java.util.concurrent.atomic.AtomicReference;

import com.meeting.repository.AdminRepository;
import com.meeting.service.rule.MatchRule;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

/**
 * 운영 설정 (APP_SETTINGS) — 반경 · 나이 · 점수 차 단계 · 평가 기간 · 무료 개수 · 금지어 처리 방식 · 최소 앱 버전.
 * 자주 읽어서 메모리에 들고 있다가 관리자가 저장하면 다시 읽는다 (서버가 여러 대면 짧은 주기로 다시 읽게 바꾼다).
 */
@Service
@RequiredArgsConstructor
public class SettingsService {

    private final AdminRepository adminRepository;
    private final AtomicReference<Map<String, String>> cache = new AtomicReference<>();

    public Map<String, String> all() {
        Map<String, String> m = cache.get();
        if (m == null) {
            m = Map.copyOf(adminRepository.settings());
            cache.set(m);
        }
        return m;
    }

    public void save(Map<String, String> values) {
        values.forEach(adminRepository::putSetting);
        cache.set(null);
    }

    private int num(String key, int def) {
        try {
            return Integer.parseInt(all().getOrDefault(key, String.valueOf(def)).trim());
        } catch (NumberFormatException e) {
            return def;
        }
    }

    public int maxDistanceKm() {
        return num("match.maxDistanceKm", 10);
    }

    public int autoExpandKm() {
        return num("match.autoExpandKm", 50);
    }

    public int ageMin() {
        return Math.max(19, num("match.ageMin", 19));
    }

    public int reviewHours() {
        return num("review.hours", 48);
    }

    public int reviewMinCount() {
        return num("review.minCount", 10);
    }

    public int freeLikes() {
        return num("free.likes", 5);
    }

    public int freeRandom() {
        return num("free.random", 3);
    }

    /** 자동 영구 정지 — 서로 다른 신고자 수 (0 = 끔) */
    public int autoBanReports() {
        return num("report.autoBan", 3);
    }

    public String filterAction() {
        return "MASK".equals(all().get("filter.action")) ? "MASK" : "BLOCK";
    }

    public String minVersion() {
        return all().getOrDefault("app.minVersion", "1.0.0");
    }

    public double[] gapSteps() {
        try {
            return Arrays.stream(all().getOrDefault("match.scoreGapSteps", "1,1.5,5").split(",")).mapToDouble(s -> Double.parseDouble(s.trim())).toArray();
        } catch (NumberFormatException e) {
            return MatchRule.DEFAULT_GAP_STEPS;
        }
    }
}
