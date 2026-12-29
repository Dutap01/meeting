package com.meeting.dto.response.admin.match;

import com.meeting.dto.response.admin.Who;

/** 관리자 매칭(대화방) 목록 — 대화 내용은 주지 않는다 */
public record AdminRoomDto(String id, String type, String status, Who a, Who b, int messageCount, String createdAt, String lastMessageAt) {
}
