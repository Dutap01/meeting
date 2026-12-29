package com.meeting.service;

import java.util.ArrayList;
import java.util.Comparator;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.concurrent.ThreadLocalRandom;

import com.meeting.dto.response.site.MatchDto;
import com.meeting.dto.response.site.MemberDto;
import com.meeting.jooq.tables.records.MemberPhotosRecord;
import com.meeting.jooq.tables.records.MembersRecord;
import com.meeting.repository.MatchRepository;
import com.meeting.repository.MemberRepository;
import com.meeting.repository.PhotoRepository;
import com.meeting.repository.RoomRepository;
import com.meeting.service.rule.MatchRule;
import com.meeting.utils.ApiError;
import com.meeting.utils.DomainException;
import com.meeting.utils.Times;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * 탐색 (docs/api.md 3-4 · 06_정책 3장) — 근처 카드 · 넘기기 · 랜덤 연결.
 * 후보: 이성 · 이용 중 · 평가 끝 · 프로필 완성 · 반경 안(부족하면 넓힘). 제외: 차단 · 요청 보낸 · 넘긴 · 대화 중.
 * 순서: 점수 차 단계(1 → 1.5 → 전체) 안에서 MatchRule.rank (점수 차 · 공통 관심사 · 거리).
 * 랜덤은 찾았을 때만 1회 차감하고, 그 뒤 좋아요 → 상대 OK 해야 대화방 (근처 탐색과 같음).
 */
@Service
@RequiredArgsConstructor
public class ExploreService {

    private static final int ENOUGH = 10;

    private final MemberRepository memberRepository;
    private final PhotoRepository photoRepository;
    private final MatchRepository matchRepository;
    private final RoomRepository roomRepository;
    private final MemberViews views;
    private final SettingsService settings;
    private final WalletService walletService;

    /** 매칭을 쓸 수 있는 상태인지 — 미완성 2001 · 평가 중 2002 */
    MembersRecord requireReady(String me) {
        MembersRecord my = memberRepository.find(me);
        if (!views.check(my, photoRepository.count(me)).ready() || my.getReviewUntil() == null) {
            throw new DomainException(ApiError.NEED_PROFILE);
        }
        if (my.getReviewUntil().isAfter(Times.now())) {
            throw new DomainException(ApiError.IN_REVIEW, null, new MemberDto.Review(true, Times.iso(my.getReviewUntil()), my.getScoreCount(), null));
        }
        return my;
    }

    /** 랜덤은 넘긴 사람도 다시 나올 수 있다 (withPassed=false) */
    private Set<String> excluded(String me, boolean withPassed) {
        Set<String> ex = new HashSet<>(matchRepository.blockedEither(me));
        ex.addAll(matchRepository.requestedIds(me));
        if (withPassed) {
            ex.addAll(matchRepository.passedIds(me));
        }
        ex.addAll(roomRepository.activePartners(me));
        return ex;
    }

    /** 반경 안 → 부족하면 넓힌 반경 → 점수 차 단계 → 순서 */
    private List<MembersRecord> ranked(MembersRecord my, boolean usePass) {
        Set<String> ex = excluded(my.getMembersId(), usePass);
        List<MembersRecord> all = memberRepository.candidates(my.getMembersId(), my.getGender(), ex, settings.ageMin(), 400);
        List<MembersRecord> near = all.stream().filter(m -> MemberViews.km(my, m) <= settings.maxDistanceKm()).toList();
        if (near.size() < ENOUGH) {
            near = all.stream().filter(m -> MemberViews.km(my, m) <= settings.autoExpandKm()).toList();
        }
        double[] steps = settings.gapSteps();
        Double myScore = MemberViews.score(my);
        List<String> myInterests = MemberViews.interests(my);
        List<MembersRecord> pool = near;
        for (int i = 0; i < steps.length; i++) {
            final int step = i;
            List<MembersRecord> inStep = near.stream().filter(m -> MatchRule.gapStep(myScore, MemberViews.score(m), steps) <= step).toList();
            if (inStep.size() >= ENOUGH || i == steps.length - 1) {
                pool = inStep;
                break;
            }
        }
        List<MembersRecord> out = new ArrayList<>(pool);
        out.sort(Comparator.comparingDouble(m -> MatchRule.rank(myScore, myInterests, MemberViews.score(m), MemberViews.interests(m), MemberViews.km(my, m))));
        return out;
    }

    private List<MemberDto.Profile> profiles(List<MembersRecord> list, MembersRecord my) {
        Map<String, List<MemberPhotosRecord>> photos = photoRepository.listAll(list.stream().map(MembersRecord::getMembersId).toList());
        return list.stream().map(m -> views.profile(m, photos.getOrDefault(m.getMembersId(), List.of()), my)).toList();
    }

    public List<MemberDto.Profile> nearby(String me) {
        MembersRecord my = requireReady(me);
        return profiles(ranked(my, true).stream().limit(30).toList(), my);
    }

    public void pass(String me, String target) {
        matchRepository.pass(me, target);
    }

    /** 랜덤 — 앞쪽 10명 중 한 명 · 없으면 null (차감 안 함) */
    @Transactional
    public MatchDto.Random random(String me) {
        MembersRecord my = requireReady(me);
        if (walletService.quota(me).randomLeft() <= 0) {
            throw new DomainException(ApiError.NO_QUOTA);
        }
        List<MembersRecord> list = ranked(my, false);
        if (list.isEmpty()) {
            return new MatchDto.Random(null);
        }
        MembersRecord pick = list.get(ThreadLocalRandom.current().nextInt(Math.min(10, list.size())));
        walletService.spendRandom(me);
        return new MatchDto.Random(profiles(List.of(pick), my).get(0));
    }
}
