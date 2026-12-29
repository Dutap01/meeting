package com.meeting.service.admin;

import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;

import com.meeting.dto.response.admin.Who;
import com.meeting.dto.response.admin.report.AdminReportDto;
import com.meeting.jooq.tables.records.MembersRecord;
import com.meeting.jooq.tables.records.ReportsRecord;
import com.meeting.repository.AdminRepository;
import com.meeting.repository.MemberRepository;
import com.meeting.utils.Times;
import com.meeting.service.SafetyService;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;

/** 관리자 화면 공통 모양 — 회원 표시(Who) · 신고 한 줄 (회원 상세 · 신고 목록 · 대시보드가 같이 쓴다) */
@Component
@RequiredArgsConstructor
public class AdminViews {

    private final MemberRepository memberRepository;
    private final AdminRepository adminRepository;

    public static Who who(Map<String, MembersRecord> members, String id) {
        MembersRecord m = members.get(id);
        return new Who(id, m == null ? "(없음)" : m.getNickname());
    }

    public List<AdminReportDto.Row> reportRows(List<ReportsRecord> list) {
        Set<String> ids = new HashSet<>();
        list.forEach(r -> {
            ids.add(r.getReporterId());
            ids.add(r.getTargetId());
        });
        Map<String, MembersRecord> members = memberRepository.findAll(ids);
        Map<String, String> admins = adminRepository.names();
        return list.stream().map(r -> new AdminReportDto.Row(r.getReportsId(), who(members, r.getReporterId()), who(members, r.getTargetId()),
                r.getReason(), r.getDetail(), r.getStatus(), r.getAction(), Times.iso(r.getInsertDttm()),
                r.getHandledBy() == null ? null : admins.getOrDefault(r.getHandledBy(), SafetyService.AUTO_BY.equals(r.getHandledBy()) ? "자동" : "-"), Times.iso(r.getHandledDttm()))).toList();
    }
}
