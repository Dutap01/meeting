package com.meeting.service;

import java.util.List;
import java.util.Map;

import com.meeting.dto.request.site.MatchRequest;
import com.meeting.dto.response.site.MemberDto;
import com.meeting.jooq.tables.records.MemberPhotosRecord;
import com.meeting.jooq.tables.records.MembersRecord;
import com.meeting.jooq.tables.records.RoomsRecord;
import com.meeting.repository.MatchRepository;
import com.meeting.repository.MemberRepository;
import com.meeting.repository.PhotoRepository;
import com.meeting.repository.RoomRepository;
import com.meeting.repository.SafetyRepository;
import com.meeting.utils.ApiError;
import com.meeting.utils.DomainException;
import com.meeting.utils.Ids;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * 차단 · 신고 (docs/api.md 3-6 · 06_정책 6장) — 차단하면 서로 탐색 · 대화에서 빠지고 열린 방은 닫힌다.
 * 신고는 대화방에서 하면 신고 시점 앞 메시지 20개를 근거로 자동 첨부하고 자동 차단한다. 운영자는 신고 건의 근거만 연다.
 */
@Service
@RequiredArgsConstructor
public class SafetyService {

    private static final int EVIDENCE = 20; // shared/constants REPORT_EVIDENCE_MAX 와 같게

    private final MatchRepository matchRepository;
    private final RoomRepository roomRepository;
    private final SafetyRepository safetyRepository;
    private final MemberRepository memberRepository;
    private final PhotoRepository photoRepository;
    private final ChatService chatService;
    private final MemberViews views;
    private final SettingsService settings;
    private final TokenService tokenService;

    /** 자동 처리의 처리자 · 제재자 표시 (관리자 id 자리) */
    public static final String AUTO_BY = "SYSTEM";

    @Transactional
    public void block(String me, String target) {
        if (me.equals(target) || memberRepository.find(target) == null) {
            throw new DomainException(ApiError.NOT_FOUND);
        }
        matchRepository.block(me, target);
        RoomsRecord room = roomRepository.activeBetween(me, target);
        if (room != null) {
            chatService.leave(me, room.getRoomsId());
        }
    }

    public void unblock(String me, String target) {
        matchRepository.unblock(me, target);
    }

    public List<MemberDto.Profile> blocks(String me) {
        MembersRecord my = memberRepository.find(me);
        List<String> ids = matchRepository.myBlocks(me);
        Map<String, MembersRecord> members = memberRepository.findAll(ids);
        Map<String, List<MemberPhotosRecord>> photos = photoRepository.listAll(ids);
        return ids.stream().filter(members::containsKey).map(id -> views.profile(members.get(id), photos.getOrDefault(id, List.of()), my)).toList();
    }

    @Transactional
    public void report(String me, MatchRequest.Report req) {
        if (me.equals(req.target()) || memberRepository.find(req.target()) == null) {
            throw new DomainException(ApiError.NOT_FOUND);
        }
        String roomId = null;
        if (req.roomId() != null && !req.roomId().isBlank()) {
            RoomsRecord r = roomRepository.find(req.roomId());
            boolean both = r != null && (r.getMemberA().equals(me) || r.getMemberB().equals(me))
                    && (r.getMemberA().equals(req.target()) || r.getMemberB().equals(req.target()));
            if (!both) {
                throw new DomainException(ApiError.NOT_FOUND);
            }
            roomId = r.getRoomsId();
        }
        String id = Ids.newId();
        safetyRepository.insertReport(id, me, req.target(), roomId, req.reason(), req.detail());
        // 신고자가 동의했을 때만 최근 대화를 근거로 — 운영팀은 이것만 연다
        if (roomId != null && req.attachEvidence()) {
            safetyRepository.addEvidence(id, roomRepository.recentMessageIds(roomId, EVIDENCE));
        }
        memberRepository.incReportCount(req.target());
        block(me, req.target());
    }

    /**
     * 자동 영구 정지 — 신고는 바로 정지로 이어지지 않는다. 관리자가 위반으로 확인(RESOLVED)한 신고가
     * 운영 설정 report.autoBan(기본 3 · 0 = 끔)건이 되는 순간 영구 정지 · 토큰 끊기 · 대화방 닫기.
     * 같은 신고자의 확인 건은 1건으로 센다 · 남은 미처리 신고는 관리자가 그대로 본다. 잘못된 정지는 회원 상세에서 푼다 (RELEASE).
     * 관리자 신고 처리(AdminReportService.handle) 뒤에 부른다. shared/constants autoBanCount 와 같은 규칙.
     * @return 정지했으면 센 확인 건수, 아니면 0
     */
    public int autoBan(String target, String reportId) {
        int threshold = settings.autoBanReports();
        if (threshold <= 0) {
            return 0;
        }
        MembersRecord m = memberRepository.find(target);
        if (m == null || "BANNED".equals(m.getStatus()) || "WITHDRAWN".equals(m.getStatus())) {
            return 0;
        }
        int n = safetyRepository.confirmedReporters(target);
        if (n < threshold) {
            return 0;
        }
        memberRepository.setStatus(target, "BANNED", null);
        tokenService.revokeAll(target);
        roomRepository.closeAllOf(target, "CLOSED_BY_ADMIN");
        safetyRepository.insertSanction(target, "BAN", "신고 확인 " + n + "건 — 자동 영구 정지", reportId, null, AUTO_BY);
        return n;
    }
}
