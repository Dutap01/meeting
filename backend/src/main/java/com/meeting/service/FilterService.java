package com.meeting.service;

import java.util.ArrayList;
import java.util.List;
import java.util.HashSet;
import java.util.Set;
import java.util.concurrent.atomic.AtomicReference;

import com.meeting.repository.SafetyRepository;
import com.meeting.service.rule.MessageFilter;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

/**
 * 금지어 검사 — 관리자 설정(규칙 · 단어 · 막기/가리기)을 메모리에 들고 있다가 저장하면 다시 읽는다.
 * 검사 규칙 자체는 MessageFilter (shared/filter 와 같은 규칙).
 */
@Service
@RequiredArgsConstructor
public class FilterService {

    private final SafetyRepository safetyRepository;
    private final SettingsService settings;
    private final AtomicReference<MessageFilter.Settings> cache = new AtomicReference<>();

    public MessageFilter.Settings settings() {
        MessageFilter.Settings s = cache.get();
        if (s == null) {
            Set<String> on = new HashSet<>();
            List<MessageFilter.CustomRule> custom = new ArrayList<>();
            safetyRepository.rules().forEach(r -> {
                if (!Boolean.TRUE.equals(r.getIsOn())) {
                    return;
                }
                if (r.getKind() == null) {
                    on.add(r.getRuleId());
                } else {
                    String v = r.getValueText() == null ? "" : r.getValueText();
                    custom.add("WORDS".equals(r.getKind())
                            ? new MessageFilter.CustomRule(r.getLabel(), "WORDS", List.of(v.split("\\n")), null)
                            : new MessageFilter.CustomRule(r.getLabel(), "PATTERN", List.of(), v));
                }
            });
            s = new MessageFilter.Settings(Set.copyOf(on), safetyRepository.words(), settings.filterAction(), List.copyOf(custom));
            cache.set(s);
        }
        return s;
    }

    public MessageFilter.Result check(String text) {
        return MessageFilter.check(text == null ? "" : text, settings());
    }

    public void reload() {
        cache.set(null);
    }
}
