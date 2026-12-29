package com.meeting.service;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;

import com.meeting.dto.request.site.ChatRequest;
import com.meeting.dto.response.site.ChatDto;
import com.meeting.jooq.tables.records.MemberPhotosRecord;
import com.meeting.jooq.tables.records.MembersRecord;
import com.meeting.jooq.tables.records.MessagesRecord;
import com.meeting.jooq.tables.records.RoomsRecord;
import com.meeting.repository.MatchRepository;
import com.meeting.repository.MemberRepository;
import com.meeting.repository.PhotoRepository;
import com.meeting.repository.RoomRepository;
import com.meeting.repository.SafetyRepository;
import com.meeting.service.infra.FileStore;
import com.meeting.service.infra.MessageCipher;
import com.meeting.service.rule.MessageFilter;
import com.meeting.utils.ApiError;
import com.meeting.utils.DomainException;
import com.meeting.utils.Ids;
import com.meeting.utils.Times;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

/**
 * 대화 (docs/api.md 3-6 · 06_정책 5장) — 방 목록 · 메시지 · 보내기 · 사진/동영상 · 읽음 · 나가기.
 * 보낼 때 서버가 금지어를 다시 검사한다: 막기면 3001(보내지 않음), 가리기면 가린 글로 저장. 걸린 기록은 원문 없이 남긴다.
 * 본문은 암호화(MessageCipher)해서 저장하고, 상대에게는 실시간(/user/queue/messages) · 푸시로 알린다.
 */
@Service
@RequiredArgsConstructor
public class ChatService {

    private static final int PAGE = 50;

    private final RoomRepository roomRepository;
    private final MemberRepository memberRepository;
    private final PhotoRepository photoRepository;
    private final MatchRepository matchRepository;
    private final SafetyRepository safetyRepository;
    private final FilterService filterService;
    private final MessageCipher cipher;
    private final FileStore files;
    private final MemberViews views;
    private final RealtimeService realtime;
    private final NotificationService notificationService;

    private static String partnerOf(RoomsRecord r, String me) {
        return r.getMemberA().equals(me) ? r.getMemberB() : r.getMemberA();
    }

    /** 내가 속한 방만 — 남의 방은 없는 것처럼 */
    private RoomsRecord myRoom(String me, String roomId) {
        RoomsRecord r = roomRepository.find(roomId);
        if (r == null || !(r.getMemberA().equals(me) || r.getMemberB().equals(me)) || "CLOSED_BY_ADMIN".equals(r.getStatus())) {
            throw new DomainException(ApiError.NOT_FOUND);
        }
        return r;
    }

    public List<ChatDto.Room> rooms(String me) {
        MembersRecord my = memberRepository.find(me);
        List<RoomsRecord> rooms = roomRepository.mine(me);
        List<String> partners = rooms.stream().map(r -> partnerOf(r, me)).toList();
        Map<String, MembersRecord> members = memberRepository.findAll(partners);
        Map<String, List<MemberPhotosRecord>> photos = photoRepository.listAll(partners);
        Map<String, Integer> unread = roomRepository.unreadCounts(me, rooms.stream().map(RoomsRecord::getRoomsId).toList());
        return rooms.stream().filter(r -> members.containsKey(partnerOf(r, me))).map(r -> {
            String p = partnerOf(r, me);
            MessagesRecord last = roomRepository.lastMessage(r.getRoomsId());
            return new ChatDto.Room(r.getRoomsId(), r.getType(), r.getStatus(), me.equals(r.getLeftBy()),
                    views.profile(members.get(p), photos.getOrDefault(p, List.of()), my),
                    last == null ? null : preview(last), Times.iso(r.getLastMessageDttm()), unread.getOrDefault(r.getRoomsId(), 0),
                    Times.iso(r.getInsertDttm()));
        }).toList();
    }

    private String preview(MessagesRecord m) {
        return switch (m.getKind()) {
            case "IMAGE" -> "사진";
            case "VIDEO" -> "동영상";
            default -> cipher.open(m.getBodyEnc());
        };
    }

    public List<ChatDto.Message> messages(String me, String roomId, String before) {
        RoomsRecord r = myRoom(me, roomId);
        LocalDateTime partnerRead = roomRepository.lastRead(roomId, partnerOf(r, me));
        return roomRepository.messages(roomId, Times.parse(before), PAGE).stream().map(m -> toDto(m, me, partnerRead)).toList();
    }

    private ChatDto.Message toDto(MessagesRecord m, String me, LocalDateTime partnerRead) {
        boolean read = me.equals(m.getSenderId()) && partnerRead != null && !partnerRead.isBefore(m.getInsertDttm());
        String text = "TEXT".equals(m.getKind()) || "SYSTEM".equals(m.getKind()) ? cipher.open(m.getBodyEnc()) : null;
        return new ChatDto.Message(m.getMessagesId(), m.getRoomsId(), m.getSenderId(), m.getKind(), text, files.url(m.getMediaKey()),
                m.getDurationSec(), Times.iso(m.getInsertDttm()), read);
    }

    @Transactional
    public ChatDto.Sent send(String me, String roomId, ChatRequest.Send req) {
        RoomsRecord r = myRoom(me, roomId);
        String partner = partnerOf(r, me);
        if (!"ACTIVE".equals(r.getStatus()) || matchRepository.blockedBetween(me, partner)) {
            throw new DomainException(ApiError.ROOM_CLOSED);
        }
        String text = null;
        String mediaKey = null;
        boolean masked = false;
        if ("TEXT".equals(req.kind())) {
            if (req.text() == null || req.text().isBlank()) {
                throw new DomainException(ApiError.BAD_REQUEST, "메시지를 적어 주세요", null);
            }
            text = req.text().trim();
            MessageFilter.Result f = filterService.check(text);
            if (f.hit()) {
                String action = filterService.settings().action();
                safetyRepository.insertLog(me, roomId, String.join(", ", f.hits()), action);
                if ("BLOCK".equals(action)) {
                    throw new DomainException(ApiError.BLOCKED_WORD, null, f.hits());
                }
                text = f.masked();
                masked = true;
            }
        } else {
            mediaKey = req.mediaId();
            if (mediaKey == null || !mediaKey.startsWith("rooms/" + roomId + "/" + me + "/")) {
                throw new DomainException(ApiError.FILE_INVALID);
            }
        }
        LocalDateTime at = Times.now();
        MessagesRecord m = new MessagesRecord();
        m.setMessagesId(Ids.newId());
        m.setRoomsId(roomId);
        m.setSenderId(me);
        m.setKind(req.kind());
        m.setBodyEnc(cipher.seal(text));
        m.setMediaKey(mediaKey);
        m.setDurationSec("VIDEO".equals(req.kind()) ? req.durationSec() : null);
        m.setInsertDttm(at);
        roomRepository.insertMessage(m.getMessagesId(), roomId, me, req.kind(), m.getBodyEnc(), mediaKey, m.getDurationSec(), at);
        roomRepository.markRead(roomId, me, at);
        ChatDto.Message dto = toDto(m, me, null);
        realtime.message(partner, dto);
        MembersRecord my = memberRepository.find(me);
        notificationService.send(partner, "MESSAGE", my.getNickname(), text != null ? text : preview(m), "ChatRoom",
                "{\"roomId\":\"" + roomId + "\"}", false);
        return new ChatDto.Sent(dto, masked);
    }

    /** 사진 · 동영상 먼저 올리기 → mediaId (보내기 때 같이) */
    public ChatDto.Media upload(String me, String roomId, MultipartFile file) {
        RoomsRecord r = myRoom(me, roomId);
        if (!"ACTIVE".equals(r.getStatus())) {
            throw new DomainException(ApiError.ROOM_CLOSED);
        }
        boolean video = file.getContentType() != null && file.getContentType().startsWith("video/");
        return new ChatDto.Media(files.save(file, "rooms/" + roomId + "/" + me, video));
    }

    public void read(String me, String roomId) {
        RoomsRecord r = myRoom(me, roomId);
        LocalDateTime at = Times.now();
        roomRepository.markRead(roomId, me, at);
        realtime.message(partnerOf(r, me), new ChatDto.ReadEvent("READ", roomId, me, Times.iso(at)));
    }

    /** 나가기 — 상대에게 시스템 메시지, 다시 못 들어간다 */
    @Transactional
    public void leave(String me, String roomId) {
        RoomsRecord r = myRoom(me, roomId);
        if (!"ACTIVE".equals(r.getStatus())) {
            return;
        }
        roomRepository.leave(roomId, me);
        system(roomId, "상대가 대화방을 나갔어요.");
    }

    /** 운영팀 안내의 보낸 사람 표시 — 앱은 이 값이면 「운영팀 안내」 카드로 그린다 (회원 id 와 겹치지 않음) */
    public static final String OPS_SENDER = "ops";

    /** 시스템 메시지 (방 열림 · 나감) */
    public void system(String roomId, String text) {
        system(roomId, null, text);
    }

    /** 시스템 메시지 — sender 가 OPS_SENDER 면 운영팀 안내 */
    public void system(String roomId, String sender, String text) {
        LocalDateTime at = Times.now();
        String id = Ids.newId();
        String enc = cipher.seal(text);
        roomRepository.insertMessage(id, roomId, sender, "SYSTEM", enc, null, null, at);
        RoomsRecord r = roomRepository.find(roomId);
        ChatDto.Message dto = new ChatDto.Message(id, roomId, sender, "SYSTEM", text, null, null, Times.iso(at), false);
        realtime.message(r.getMemberA(), dto);
        realtime.message(r.getMemberB(), dto);
    }
}
