package com.meeting.controller.admin;

import com.meeting.dto.internal.AdminCtx;
import com.meeting.dto.request.admin.member.AdminMemberRequest;
import com.meeting.dto.request.admin.report.AdminReportRequest;
import com.meeting.dto.response.admin.dashboard.DashboardDto;
import com.meeting.dto.response.admin.match.AdminRoomDto;
import com.meeting.dto.response.admin.member.AdminMemberDto;
import com.meeting.dto.response.admin.report.AdminReportDto;
import com.meeting.service.admin.AdminDashboardService;
import com.meeting.service.admin.AdminMatchService;
import com.meeting.service.admin.AdminMemberService;
import com.meeting.service.admin.AdminReportService;
import com.meeting.utils.ApiResult;
import com.meeting.utils.PageResult;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

/** 대시보드(W-02) · 회원(W-03) · 매칭(W-04) · 신고(W-05) */
@RestController
@RequestMapping("/api/admin")
@RequiredArgsConstructor
public class AdminMemberController {

    private final AdminDashboardService dashboardService;
    private final AdminMemberService memberService;
    private final AdminMatchService matchService;
    private final AdminReportService reportService;

    @GetMapping("/dashboard")
    public ApiResult<DashboardDto> dashboard() {
        return ApiResult.ok(dashboardService.dashboard());
    }

    @GetMapping("/members")
    public ApiResult<PageResult<AdminMemberDto.Row>> members(@RequestParam(required = false) String q, @RequestParam(required = false) String status,
                                                            @RequestParam(required = false) Integer page, @RequestParam(required = false) Integer size) {
        return ApiResult.ok(memberService.list(q, status, page, size));
    }

    @GetMapping("/members/{id}")
    public ApiResult<AdminMemberDto.Detail> member(@PathVariable String id, HttpServletRequest http) {
        return ApiResult.ok(memberService.detail(id, AdminCtx.of(http)));
    }

    @PostMapping("/members/{id}/status")
    public ApiResult<Void> status(@PathVariable String id, @Valid @RequestBody AdminMemberRequest.Status req, HttpServletRequest http) {
        memberService.setStatus(id, req, AdminCtx.of(http));
        return ApiResult.ok();
    }

    @GetMapping("/matches")
    public ApiResult<PageResult<AdminRoomDto>> matches(@RequestParam(required = false) String status,
                                                       @RequestParam(required = false) Integer page, @RequestParam(required = false) Integer size) {
        return ApiResult.ok(matchService.list(status, page, size));
    }

    @PostMapping("/matches/{id}/close")
    public ApiResult<Void> close(@PathVariable String id, HttpServletRequest http) {
        matchService.close(id, AdminCtx.of(http));
        return ApiResult.ok();
    }

    @GetMapping("/reports")
    public ApiResult<PageResult<AdminReportDto.Row>> reports(@RequestParam(required = false) String status,
                                                             @RequestParam(required = false) Integer page, @RequestParam(required = false) Integer size) {
        return ApiResult.ok(reportService.list(status, page, size));
    }

    @GetMapping("/reports/{id}")
    public ApiResult<AdminReportDto.Detail> report(@PathVariable String id, HttpServletRequest http) {
        return ApiResult.ok(reportService.detail(id, AdminCtx.of(http)));
    }

    @PostMapping("/reports/{id}/ops-notice")
    public ApiResult<Void> opsNotice(@PathVariable String id, @Valid @RequestBody AdminReportRequest.OpsNotice req, HttpServletRequest http) {
        reportService.opsNotice(id, req, AdminCtx.of(http));
        return ApiResult.ok();
    }

    @PostMapping("/reports/{id}/handle")
    public ApiResult<Void> handle(@PathVariable String id, @Valid @RequestBody AdminReportRequest.Handle req, HttpServletRequest http) {
        reportService.handle(id, req, AdminCtx.of(http));
        return ApiResult.ok();
    }
}
