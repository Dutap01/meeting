package com.meeting.dto.response.site;

/** 대화 응답 */
public final class ChatDto {

    private ChatDto() {
    }

    /** 대화방 한 줄 — 상대가 나갔거나 닫힌 방도 목록에 남는다 (status) */
    public record Room(String id, String type, String status, boolean leftByMe, MemberDto.Profile partner,
                       String lastText, String lastMessageAt, int unread, String createdAt) {
    }

    /** 메시지 — read 는 내가 보낸 것을 상대가 읽었나 (1 표시) */
    public record Message(String id, String roomId, String senderId, String kind, String text, String mediaUrl,
                          Integer durationSec, String sentAt, boolean read) {
    }

    /** 보낸 결과 — masked=true 면 금지어를 가려서 보냄 */
    public record Sent(Message message, boolean masked) {
    }

    public record Media(String mediaId) {
    }

    /** 실시간 — 상대가 읽음 */
    public record ReadEvent(String type, String roomId, String readerId, String at) {
    }
}
