package com.meeting.dto.response.admin.member;

import java.util.List;

import com.meeting.dto.response.admin.report.AdminReportDto;

/** 관리자 회원 목록 · 상세 — 첫인상 점수 · 신고 수 · 마지막 접속까지 (접속 중 여부는 집계만) */
public final class AdminMemberDto {

    private AdminMemberDto() {
    }

    public record Row(String id, String nickname, String gender, int age, String region, String status, Double score, int scoreCount,
                      int reportCount, String joinedAt, String lastActiveAt, String photoUrl) {
    }

    public record Sanction(String level, String reason, String until, String by, String at) {
    }

    public record Detail(Row member, String intro, List<String> interests, List<String> photoUrls, String job, Integer heightCm,
                         String education, String lookingFor, String reviewUntil, String suspendedUntil, List<String> providers,
                         List<AdminReportDto.Row> reports, List<Sanction> sanctions) {
    }
}
