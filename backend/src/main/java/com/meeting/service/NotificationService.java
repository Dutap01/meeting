package com.meeting.service;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.Set;

import com.meeting.dto.response.site.SupportDto;
import com.meeting.jooq.tables.records.MembersRecord;
import com.meeting.jooq.tables.records.NoticesRecord;
import com.meeting.jooq.tables.records.NotificationsRecord;
import com.meeting.repository.AuthRepository;
import com.meeting.repository.MemberRepository;
import com.meeting.repository.NotificationRepository;
import com.meeting.repository.PhotoRepository;
import com.meeting.repository.SupportRepository;
import com.meeting.service.infra.PushSender;
import com.meeting.utils.Times;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

/**
 * 알림 (docs/api.md 3-7 · 06_정책 7장) — 받은 좋아요 · OK · 새 메시지 · 상담 답변 · 점수 결과 · 신고 결과를 저장하고
 * 실시간(/user/queue/notify) · 푸시로 알린다. 목록 맨 위에는 해야 할 일(프로필 미완성 · 하트 소진)을 고정하고
 * 안 읽은 공지를 섞는다. 회원 알림 설정(메시지 · 매칭 · 미리보기)에 따라 푸시를 거른다.
 */
@Service
@RequiredArgsConstructor
public class NotificationService {

    /** 알림 종류 → 푸시 설정 항목 */
    private static final Set<String> MESSAGE_KINDS = Set.of("MESSAGE");
    private static final Set<String> MATCH_KINDS = Set.of("LIKE", "MATCH");

    private final NotificationRepository notificationRepository;
    private final MemberRepository memberRepository;
    private final PhotoRepository photoRepository;
    private final SupportRepository supportRepository;
    private final AuthRepository authRepository;
    private final WalletService walletService;
    private final MemberViews views;
    private final RealtimeService realtime;
    private final PushSender pushSender;

    /** 새 메시지 알림은 저장하지 않고(대화 목록이 대신) 실시간 · 푸시만 — save=false */
    public void send(String memberId, String kind, String title, String body, String screen, String params, boolean save) {
        if (save) {
            notificationRepository.insert(memberId, kind, title, body, screen, params);
        }
        realtime.notify(memberId, Map.of("kind", kind, "title", title));
        MembersRecord m = memberRepository.find(memberId);
        if (m == null) {
            return;
        }
        boolean allowed = MESSAGE_KINDS.contains(kind) ? Boolean.TRUE.equals(m.getNotifyMessage())
                : !MATCH_KINDS.contains(kind) || Boolean.TRUE.equals(m.getNotifyMatch());
        if (allowed) {
            boolean preview = Boolean.TRUE.equals(m.getNotifyPreview());
            pushSender.send(authRepository.pushTokens(memberId), title, preview ? body : "새 알림이 있어요");
        }
    }

    public void send(String memberId, String kind, String title, String body, String screen, String params) {
        send(memberId, kind, title, body, screen, params, true);
    }

    public SupportDto.Notifications list(String me) {
        MembersRecord m = memberRepository.find(me);
        LocalDateTime seen = m.getNotiSeenDttm();
        List<SupportDto.Notification> out = new ArrayList<>();
        // 해야 할 일 — 늘 위에
        if (!views.check(m, photoRepository.count(me)).ready()) {
            out.add(new SupportDto.Notification("todo-profile", "TODO", "프로필을 완성해 주세요", "사진 3장 · 자기소개 20자를 채우면 매칭이 시작돼요",
                    Times.iso(Times.now()), false, true, "EditProfile", null));
        }
        if (walletService.quota(me).likesLeft() == 0) {
            out.add(new SupportDto.Notification("todo-hearts", "TODO", "오늘 하트를 다 썼어요", "충전하거나 내일 무료 하트를 받아요",
                    Times.iso(Times.now()), false, true, "Shop", null));
        }
        // 안 읽은 공지 (최근 3개)
        Set<String> read = supportRepository.readNoticeIds(me);
        int newNotices = 0;
        for (NoticesRecord n : supportRepository.notices()) {
            if (read.contains(n.getNoticesId()) || newNotices >= 3) {
                continue;
            }
            newNotices++;
            boolean isNew = seen == null || n.getInsertDttm().isAfter(seen);
            out.add(new SupportDto.Notification("nt-" + n.getNoticesId(), "NOTICE", "새 공지 · " + n.getTitle(), n.getTag(),
                    Times.iso(n.getInsertDttm()), isNew, false, "Notice", "{\"id\":\"" + n.getNoticesId() + "\"}"));
        }
        for (NotificationsRecord n : notificationRepository.recent(me, 50)) {
            boolean isNew = seen == null || n.getInsertDttm().isAfter(seen);
            out.add(new SupportDto.Notification(n.getNotificationsId(), n.getKind(), n.getTitle(), n.getBody(), Times.iso(n.getInsertDttm()),
                    isNew, false, n.getLinkScreen(), n.getLinkParams()));
        }
        int unseen = (int) out.stream().filter(SupportDto.Notification::isNew).count();
        return new SupportDto.Notifications(out, unseen);
    }

    public void seen(String me) {
        memberRepository.setNotiSeen(me, Times.now());
    }
}
