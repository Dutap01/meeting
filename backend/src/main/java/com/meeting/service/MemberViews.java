package com.meeting.service;

import java.math.BigDecimal;
import java.util.Arrays;
import java.util.List;

import com.meeting.dto.request.site.ProfileRequest;
import com.meeting.dto.response.site.MemberDto;
import com.meeting.jooq.tables.records.MemberPhotosRecord;
import com.meeting.jooq.tables.records.MembersRecord;
import com.meeting.repository.AuthRepository;
import com.meeting.repository.PhotoRepository;
import com.meeting.service.infra.FileStore;
import com.meeting.service.rule.MatchRule;
import com.meeting.service.rule.ProfileRule;
import com.meeting.utils.Times;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;
import tools.jackson.core.type.TypeReference;
import tools.jackson.databind.json.JsonMapper;

/**
 * 회원 → 응답 모양. 다른 회원(Profile)에게는 점수 · 상태 · 생일 · 정확 위치 · 로그인 수단 · 접속 여부를 빼고 준다.
 * 관심사는 쉼표 문자열, 질문 답변은 JSON 으로 저장돼 있다.
 */
@Component
@RequiredArgsConstructor
public class MemberViews {

    private final JsonMapper json;
    private final FileStore files;
    private final PhotoRepository photoRepository;
    private final AuthRepository authRepository;

    public static List<String> interests(MembersRecord m) {
        String s = m.getInterests();
        return s == null || s.isBlank() ? List.of() : Arrays.stream(s.split(",")).filter(x -> !x.isBlank()).toList();
    }

    public List<MemberDto.Prompt> prompts(MembersRecord m) {
        if (m.getPrompts() == null || m.getPrompts().isBlank()) {
            return List.of();
        }
        try {
            return json.readValue(m.getPrompts(), new TypeReference<List<MemberDto.Prompt>>() { });
        } catch (RuntimeException e) {
            return List.of();
        }
    }

    public String promptsJson(List<ProfileRequest.PromptItem> items) {
        return json.writeValueAsString(items.stream().map(p -> new MemberDto.Prompt(p.q().trim(), p.a() == null ? "" : p.a().trim())).toList());
    }

    public List<MemberDto.Photo> photos(List<MemberPhotosRecord> list) {
        return list.stream().map(p -> new MemberDto.Photo(p.getMemberPhotosId(), files.url(p.getFileKey()), p.getSortOrder())).toList();
    }

    public static double km(MembersRecord a, MembersRecord b) {
        return MatchRule.km(d(a.getLat()), d(a.getLng()), d(b.getLat()), d(b.getLng()));
    }

    private static Double d(BigDecimal v) {
        return v == null ? null : v.doubleValue();
    }

    public static Double score(MembersRecord m) {
        return m.getScore() == null ? null : m.getScore().doubleValue();
    }

    /** 다른 회원 — viewer 기준 거리 구간 · 겹치는 관심사 */
    public MemberDto.Profile profile(MembersRecord m, List<MemberPhotosRecord> ph, MembersRecord viewer) {
        List<String> its = interests(m);
        return new MemberDto.Profile(m.getMembersId(), m.getNickname(), m.getGender(), ProfileRule.age(m.getBirth(), Times.today()),
                m.getRegion(), MatchRule.distanceLabel(km(viewer, m)), m.getIntro(), its, photos(ph),
                m.getJob(), m.getHeightCm() == null ? null : m.getHeightCm().intValue(), m.getEducation(), m.getMbti(),
                m.getDrinking(), m.getSmoking(), m.getReligion(), m.getLookingFor(), prompts(m),
                new MemberDto.Verified(Boolean.TRUE.equals(m.getPhoneVerified()), Boolean.TRUE.equals(m.getPhotoVerified())),
                MatchRule.common(interests(viewer), its));
    }

    public MemberDto.Profile profile(MembersRecord m, MembersRecord viewer) {
        return profile(m, photoRepository.list(m.getMembersId()), viewer);
    }

    public ProfileRule.Check check(MembersRecord m, int photoCount) {
        boolean answered = prompts(m).stream().anyMatch(p -> p.a() != null && !p.a().isBlank());
        return ProfileRule.check(m.getIntro(), photoCount, interests(m).size(), answered, m.getLookingFor());
    }

    /** 내 정보 */
    public MemberDto.Me me(MembersRecord m) {
        List<MemberPhotosRecord> ph = photoRepository.list(m.getMembersId());
        boolean inReview = m.getReviewUntil() != null && m.getReviewUntil().isAfter(Times.now());
        List<String> providers = authRepository.ofMember(m.getMembersId()).stream().map(a -> a.getProvider()).toList();
        return new MemberDto.Me(m.getMembersId(), m.getNickname(), m.getGender(), ProfileRule.age(m.getBirth(), Times.today()),
                m.getBirth().toString(), m.getRegion(), m.getIntro(), interests(m), photos(ph),
                m.getJob(), m.getHeightCm() == null ? null : m.getHeightCm().intValue(), m.getEducation(), m.getMbti(),
                m.getDrinking(), m.getSmoking(), m.getReligion(), m.getLookingFor(), prompts(m),
                new MemberDto.Verified(Boolean.TRUE.equals(m.getPhoneVerified()), Boolean.TRUE.equals(m.getPhotoVerified())),
                m.getStatus(), Times.iso(m.getSuspendedUntil()), Times.iso(m.getInsertDttm()), providers,
                check(m, ph.size()),
                new MemberDto.Review(inReview, Times.iso(m.getReviewUntil()), m.getScoreCount(), score(m)),
                new MemberDto.Notify(Boolean.TRUE.equals(m.getNotifyMessage()), Boolean.TRUE.equals(m.getNotifyMatch()), Boolean.TRUE.equals(m.getNotifyPreview())));
    }
}
