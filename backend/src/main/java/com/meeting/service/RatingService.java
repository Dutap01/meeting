package com.meeting.service;

import java.util.List;
import java.util.Map;

import com.meeting.dto.response.site.MemberDto;
import com.meeting.jooq.tables.records.MemberPhotosRecord;
import com.meeting.jooq.tables.records.MembersRecord;
import com.meeting.repository.MatchRepository;
import com.meeting.repository.MemberRepository;
import com.meeting.repository.PhotoRepository;
import com.meeting.service.rule.MatchRule;
import com.meeting.utils.ApiError;
import com.meeting.utils.DomainException;
import com.meeting.utils.Times;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * 첫인상 평가 (docs/api.md 3-3 · 06_정책 2장) — 가입 후 평가 기간(48시간) 동안 이성들이 1~5점.
 * 준 점수 · 받은 점수는 상대에게 보이지 않는다. 기간이 끝나면 평균을 점수로 정하고(배치),
 * 최소 평가 수 미만이면 기간을 하루 늘린다.
 */
@Slf4j
@Service
@RequiredArgsConstructor
public class RatingService {

    private final MemberRepository memberRepository;
    private final PhotoRepository photoRepository;
    private final MatchRepository matchRepository;
    private final MemberViews views;
    private final SettingsService settings;
    private final NotificationService notificationService;

    public List<MemberDto.Profile> todo(String me) {
        MembersRecord my = memberRepository.find(me);
        List<MembersRecord> list = memberRepository.reviewTodo(me, my.getGender(), 20);
        Map<String, List<MemberPhotosRecord>> photos = photoRepository.listAll(list.stream().map(MembersRecord::getMembersId).toList());
        return list.stream().filter(m -> photos.getOrDefault(m.getMembersId(), List.of()).size() >= 1)
                .map(m -> views.profile(m, photos.get(m.getMembersId()), my)).toList();
    }

    @Transactional
    public void rate(String me, String target, int score) {
        MembersRecord my = memberRepository.find(me);
        MembersRecord t = memberRepository.find(target);
        if (t == null || t.getGender().equals(my.getGender()) || t.getReviewUntil() == null || t.getReviewUntil().isBefore(Times.now())) {
            throw new DomainException(ApiError.TARGET_UNAVAILABLE);
        }
        if (!matchRepository.rate(target, me, score)) {
            throw new DomainException(ApiError.BAD_REQUEST, "이미 평가했어요", null);
        }
        // 평가 수만 바로 반영 (점수는 기간이 끝난 뒤)
        memberRepository.setScore(target, null, matchRepository.scores(target).size());
    }

    /** 10분마다 — 평가 기간이 끝난 회원의 점수 정하기 */
    @Scheduled(fixedDelay = 600_000, initialDelay = 60_000)
    @Transactional
    public void settleScores() {
        for (MembersRecord m : memberRepository.reviewEnded(Times.now())) {
            List<Integer> scores = matchRepository.scores(m.getMembersId());
            if (scores.size() < settings.reviewMinCount() && m.getReviewUntil().isAfter(Times.now().minusDays(7))) {
                memberRepository.extendReview(m.getMembersId(), Times.now().plusDays(1));
                continue;
            }
            Double avg = MatchRule.avg(scores);
            memberRepository.setScore(m.getMembersId(), avg == null ? 3.0 : avg, scores.size());
            notificationService.send(m.getMembersId(), "SCORE", "첫인상 평가가 끝났어요", "이제 나와 맞는 사람을 소개해 드려요", "Explore", null);
        }
    }
}
