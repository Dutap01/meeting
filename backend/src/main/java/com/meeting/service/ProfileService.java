package com.meeting.service;

import java.util.List;

import com.meeting.dto.internal.ProfilePatch;
import com.meeting.dto.request.site.ProfileRequest;
import com.meeting.dto.response.site.MemberDto;
import com.meeting.jooq.tables.records.MemberPhotosRecord;
import com.meeting.jooq.tables.records.MembersRecord;
import com.meeting.repository.AuthRepository;
import com.meeting.repository.MemberRepository;
import com.meeting.repository.PhotoRepository;
import com.meeting.service.infra.FileStore;
import com.meeting.service.rule.MessageFilter;
import com.meeting.service.rule.ProfileRule;
import com.meeting.utils.ApiError;
import com.meeting.utils.DomainException;
import com.meeting.utils.Ids;
import com.meeting.utils.Times;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

/**
 * 내 프로필 (docs/api.md 3-2) — 자기소개 · 관심사 · 기본 정보(키 · 직업 · 학력) · 사진 3~6장 · 알림 설정.
 * 자기소개 · 질문 답변 · 직업도 금지어(연락처 · 메신저) 검사를 한다. 필수(사진 3 · 소개 20자)를 처음 채우면 첫인상 평가 48시간 시작.
 */
@Service
@RequiredArgsConstructor
public class ProfileService {

    private final MemberRepository memberRepository;
    private final PhotoRepository photoRepository;
    private final AuthRepository authRepository;
    private final MemberViews views;
    private final FileStore files;
    private final FilterService filterService;
    private final SettingsService settings;

    public MemberDto.Me me(String me) {
        MembersRecord m = memberRepository.find(me);
        if (m == null) {
            throw new DomainException(ApiError.AUTH_REQUIRED);
        }
        memberRepository.touch(me);
        return views.me(m);
    }

    @Transactional
    public MemberDto.Me patch(String me, ProfileRequest.Patch req) {
        if (!ProfileRule.heightOk(req.heightCm() == null || req.heightCm() == 0 ? null : req.heightCm())) {
            throw new DomainException(ApiError.BAD_REQUEST, "키는 " + ProfileRule.HEIGHT_MIN + "~" + ProfileRule.HEIGHT_MAX + "cm 로 적어 주세요", null);
        }
        if (req.intro() != null && !req.intro().isBlank() && req.intro().trim().length() < ProfileRule.INTRO_MIN) {
            throw new DomainException(ApiError.BAD_REQUEST, "자기소개는 " + ProfileRule.INTRO_MIN + "자 이상 적어 주세요", null);
        }
        StringBuilder text = new StringBuilder();
        if (req.intro() != null) {
            text.append(req.intro()).append(' ');
        }
        if (req.job() != null) {
            text.append(req.job()).append(' ');
        }
        if (req.prompts() != null) {
            req.prompts().forEach(p -> text.append(p.a() == null ? "" : p.a()).append(' '));
        }
        MessageFilter.Result r = filterService.check(text.toString());
        if (r.hit()) {
            throw new DomainException(ApiError.BLOCKED_WORD, "프로필에 " + String.join(" · ", r.hits()) + " 은(는) 쓸 수 없어요", r.hits());
        }
        memberRepository.updateProfile(me, new ProfilePatch(req.intro(), req.interests(), req.job(), req.heightCm(), req.education(),
                req.mbti(), req.drinking(), req.smoking(), req.religion(), req.lookingFor(),
                req.prompts() == null ? null : views.promptsJson(req.prompts()), req.region(), req.lat(), req.lng()));
        startReviewIfReady(me);
        return views.me(memberRepository.find(me));
    }

    /** 필수를 처음 채우면 평가 기간 시작 */
    private void startReviewIfReady(String me) {
        MembersRecord m = memberRepository.find(me);
        if (m.getReviewUntil() == null && views.check(m, photoRepository.count(me)).ready()) {
            memberRepository.startReviewIfNone(me, Times.now().plusHours(settings.reviewHours()));
        }
    }

    @Transactional
    public MemberDto.Photo addPhoto(String me, MultipartFile file) {
        int count = photoRepository.count(me);
        if (count >= ProfileRule.PHOTO_MAX) {
            throw new DomainException(ApiError.PHOTO_LIMIT);
        }
        String key = files.save(file, "photos/" + me, false);
        String id = Ids.newId();
        photoRepository.insert(id, me, key, count);
        startReviewIfReady(me);
        return new MemberDto.Photo(id, files.url(key), count);
    }

    /** 3장 미만이 되면 매칭이 잠긴다 (앱이 미리 안내) */
    @Transactional
    public List<MemberDto.Photo> deletePhoto(String me, String photoId) {
        if (photoRepository.deactivate(photoId, me) == 0) {
            throw new DomainException(ApiError.NOT_FOUND);
        }
        List<MemberPhotosRecord> rest = photoRepository.list(me);
        photoRepository.reorder(me, rest.stream().map(MemberPhotosRecord::getMemberPhotosId).toList());
        return views.photos(photoRepository.list(me));
    }

    @Transactional
    public List<MemberDto.Photo> reorder(String me, List<String> ids) {
        photoRepository.reorder(me, ids);
        return views.photos(photoRepository.list(me));
    }

    public void notify(String me, ProfileRequest.Notify req) {
        memberRepository.setNotify(me, req.message(), req.match(), req.preview());
    }

    public void pushToken(String me, ProfileRequest.PushToken req) {
        authRepository.savePushToken(me, req.token(), req.platform());
    }
}
