package com.meeting.dto.response.site;

/** 탐색 · 좋아요 응답 */
public final class MatchDto {

    private MatchDto() {
    }

    /** 받은 · 보낸 좋아요 한 줄 */
    public record Like(String id, String via, String status, String createdAt, MemberDto.Profile member) {
    }

    /** 좋아요 보낸 결과 — SENT(상대 OK 기다림) · MATCHED(상대가 먼저 보내 바로 대화방) */
    public record LikeResult(String status, String roomId) {
    }

    /** OK 결과 */
    public record Accepted(String roomId) {
    }

    /** 랜덤 연결 — 없으면 member=null (차감 안 함) */
    public record Random(MemberDto.Profile member) {
    }
}
