package com.meeting.service;

import java.util.List;

import com.meeting.dto.response.site.SupportDto;
import com.meeting.jooq.tables.records.EventBannersRecord;
import com.meeting.repository.SupportRepository;
import com.meeting.service.infra.FileStore;
import com.meeting.service.rule.MessageFilter;
import com.meeting.service.rule.ProfileRule;
import com.meeting.utils.Times;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

/** 앱이 처음에 받는 설정값 · 홈 이벤트 배너 (docs/api.md 3-8) — 로그인 전에도 연다 */
@Service
@RequiredArgsConstructor
public class AppConfigService {

    private final SettingsService settings;
    private final FilterService filterService;
    private final SupportRepository supportRepository;
    private final FileStore files;

    public SupportDto.Config config() {
        MessageFilter.Settings f = filterService.settings();
        return new SupportDto.Config(settings.freeLikes(), settings.freeRandom(), f.onRules().stream().sorted().toList(), f.words(), f.action(),
                ProfileRule.INTRO_MIN, ProfileRule.PHOTO_MIN, ProfileRule.PHOTO_MAX, ProfileRule.HEIGHT_MIN, ProfileRule.HEIGHT_MAX,
                SupportService.CATEGORIES, settings.minVersion(), f.custom());
    }

    public List<SupportDto.Event> events() {
        return supportRepository.liveEvents(Times.today()).stream().map(this::event).toList();
    }

    public SupportDto.Event event(EventBannersRecord e) {
        return new SupportDto.Event(e.getEventBannersId(), e.getTitle(), e.getSub(), e.getEmoji(), files.url(e.getImageKey()),
                List.of(e.getColorFrom(), e.getColorTo()), e.getLink(),
                e.getStartDate() == null ? null : e.getStartDate().toString(), e.getEndDate() == null ? null : e.getEndDate().toString());
    }
}
