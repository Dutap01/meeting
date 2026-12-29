package com.meeting.service;

import java.util.List;
import java.util.Map;
import java.util.function.Function;

import com.meeting.dto.response.site.MatchDto;
import com.meeting.dto.response.site.MemberDto;
import com.meeting.jooq.tables.records.LikeRequestsRecord;
import com.meeting.jooq.tables.records.MemberPhotosRecord;
import com.meeting.jooq.tables.records.MembersRecord;
import com.meeting.jooq.tables.records.RoomsRecord;
import com.meeting.repository.MatchRepository;
import com.meeting.repository.MemberRepository;
import com.meeting.repository.PhotoRepository;
import com.meeting.repository.RoomRepository;
import com.meeting.utils.ApiError;
import com.meeting.utils.DomainException;
import com.meeting.utils.Ids;
import com.meeting.utils.Times;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * 좋아요 요청 (docs/api.md 3-4 · 06_정책 3장) — 하트를 누르면 PENDING, 받은 사람이 OK 해야 대화방이 열린다.
 * 근처 탐색(NEARBY)은 보낼 때 하트 1 차감(무료 먼저), 랜덤(RANDOM)은 찾을 때 이미 차감.
 * 상대가 이미 나에게 보냈으면 바로 OK 처리(MATCHED). 거절은 상대에게 알리지 않는다.
 */
@Service
@RequiredArgsConstructor
public class LikeService {

    private final MatchRepository matchRepository;
    private final MemberRepository memberRepository;
    private final PhotoRepository photoRepository;
    private final RoomRepository roomRepository;
    private final ExploreService exploreService;
    private final WalletService walletService;
    private final ChatService chatService;
    private final NotificationService notificationService;
    private final MemberViews views;

    @Transactional
    public MatchDto.LikeResult like(String me, String target, String via) {
        MembersRecord my = exploreService.requireReady(me);
        MembersRecord t = available(me, target);
        if (t.getGender().equals(my.getGender())) {
            throw new DomainException(ApiError.TARGET_UNAVAILABLE);
        }
        if (matchRepository.findPair(me, target) != null) {
            throw new DomainException(ApiError.ALREADY_REQUESTED);
        }
        LikeRequestsRecord reverse = matchRepository.findPair(target, me);
        if (reverse != null && "PENDING".equals(reverse.getStatus())) {
            return new MatchDto.LikeResult("MATCHED", accept(me, reverse.getLikeRequestsId()).roomId());
        }
        if ("NEARBY".equals(via)) {
            walletService.spendLike(me);
        }
        matchRepository.insertLike(Ids.newId(), me, target, via);
        notificationService.send(target, "LIKE", "누군가 좋아요를 보냈어요", "OK 하면 대화가 시작돼요", "Likes", null);
        return new MatchDto.LikeResult("SENT", null);
    }

    /** 대화 · 좋아요를 할 수 있는 상대 — 이용 중 · 차단 아님 */
    private MembersRecord available(String me, String target) {
        MembersRecord t = memberRepository.find(target);
        if (t == null || me.equals(target) || !"ACTIVE".equals(t.getStatus()) || matchRepository.blockedBetween(me, target)) {
            throw new DomainException(ApiError.TARGET_UNAVAILABLE);
        }
        return t;
    }

    public List<MatchDto.Like> incoming(String me) {
        return toDto(me, matchRepository.incoming(me), LikeRequestsRecord::getFromId);
    }

    public List<MatchDto.Like> outgoing(String me) {
        return toDto(me, matchRepository.outgoing(me), LikeRequestsRecord::getToId);
    }

    private List<MatchDto.Like> toDto(String me, List<LikeRequestsRecord> list, Function<LikeRequestsRecord, String> other) {
        MembersRecord my = memberRepository.find(me);
        List<String> ids = list.stream().map(other).toList();
        Map<String, MembersRecord> members = memberRepository.findAll(ids);
        Map<String, List<MemberPhotosRecord>> photos = photoRepository.listAll(ids);
        return list.stream()
                .filter(l -> members.containsKey(other.apply(l)) && "ACTIVE".equals(members.get(other.apply(l)).getStatus()))
                .map(l -> new MatchDto.Like(l.getLikeRequestsId(), l.getVia(), l.getStatus(), Times.iso(l.getInsertDttm()),
                        views.profile(members.get(other.apply(l)), photos.getOrDefault(other.apply(l), List.of()), my)))
                .toList();
    }

    /** OK → 대화방 (종류 = 보낸 경로) · 보낸 사람에게 알림 */
    @Transactional
    public MatchDto.Accepted accept(String me, String likeId) {
        LikeRequestsRecord l = matchRepository.findLike(likeId);
        if (l == null || !l.getToId().equals(me)) {
            throw new DomainException(ApiError.NOT_FOUND);
        }
        available(me, l.getFromId());
        if (!matchRepository.respond(likeId, "ACCEPTED")) {
            throw new DomainException(ApiError.BAD_REQUEST, "이미 처리한 좋아요예요", null);
        }
        RoomsRecord existing = roomRepository.activeBetween(l.getFromId(), me);
        if (existing != null) {
            return new MatchDto.Accepted(existing.getRoomsId());
        }
        String roomId = Ids.newId();
        roomRepository.insert(roomId, l.getVia(), l.getFromId(), me);
        chatService.system(roomId, "RANDOM".equals(l.getVia()) ? "랜덤 연결로 만났어요. 먼저 인사해 보세요!" : "서로 OK 했어요. 먼저 인사해 보세요!");
        MembersRecord my = memberRepository.find(me);
        notificationService.send(l.getFromId(), "MATCH", my.getNickname() + "님이 OK 했어요", "지금 대화를 시작해 보세요",
                "ChatRoom", "{\"roomId\":\"" + roomId + "\"}");
        return new MatchDto.Accepted(roomId);
    }

    /** 보낸 좋아요 취소 — 받은 사람 목록에서 사라진다. 쓴 하트는 돌려주지 않는다 (지갑을 건드리지 않음) */
    @Transactional
    public void cancel(String me, String likeId) {
        LikeRequestsRecord l = matchRepository.findLike(likeId);
        if (l == null || !l.getFromId().equals(me)) {
            throw new DomainException(ApiError.NOT_FOUND);
        }
        if (!matchRepository.respond(likeId, "CANCELED")) {
            throw new DomainException(ApiError.BAD_REQUEST, "이미 처리된 좋아요예요", null);
        }
    }

    @Transactional
    public void decline(String me, String likeId) {
        LikeRequestsRecord l = matchRepository.findLike(likeId);
        if (l == null || !l.getToId().equals(me)) {
            throw new DomainException(ApiError.NOT_FOUND);
        }
        matchRepository.respond(likeId, "DECLINED");
    }

    /** 상대 프로필 */
    public MemberDto.Profile member(String me, String id) {
        MembersRecord t = available(me, id);
        return views.profile(t, memberRepository.find(me));
    }
}
