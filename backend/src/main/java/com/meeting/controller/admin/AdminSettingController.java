package com.meeting.controller.admin;

import java.util.Map;

import com.meeting.dto.internal.AdminCtx;
import com.meeting.dto.request.admin.setting.AdminSettingRequest;
import com.meeting.dto.response.admin.setting.AdminSettingDto;
import com.meeting.service.admin.AdminSettingService;
import com.meeting.utils.ApiResult;
import com.meeting.utils.PageResult;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

/** 요금(W-08) · 충전 기록 · 금지어(W-07) · 운영 설정(W-06) · 조치 기록 */
@RestController
@RequestMapping("/api/admin")
@RequiredArgsConstructor
public class AdminSettingController {

    private final AdminSettingService settingService;

    @GetMapping("/pricing")
    public ApiResult<AdminSettingDto.Pricing> pricing() {
        return ApiResult.ok(settingService.pricing());
    }

    @PutMapping("/pricing")
    public ApiResult<AdminSettingDto.Pricing> savePricing(@Valid @RequestBody AdminSettingRequest.Pricing req, HttpServletRequest http) {
        return ApiResult.ok(settingService.savePricing(req, AdminCtx.of(http)));
    }

    @GetMapping("/purchases")
    public ApiResult<PageResult<AdminSettingDto.Purchase>> purchases(@RequestParam(required = false) Integer page, @RequestParam(required = false) Integer size) {
        return ApiResult.ok(settingService.purchases(page, size));
    }

    @GetMapping("/filter")
    public ApiResult<AdminSettingDto.Filter> filter() {
        return ApiResult.ok(settingService.filter());
    }

    @PutMapping("/filter")
    public ApiResult<AdminSettingDto.Filter> saveFilter(@Valid @RequestBody AdminSettingRequest.Filter req, HttpServletRequest http) {
        return ApiResult.ok(settingService.saveFilter(req, AdminCtx.of(http)));
    }

    @PostMapping("/filter/test")
    public ApiResult<AdminSettingDto.FilterTest> testFilter(@Valid @RequestBody AdminSettingRequest.FilterTest req) {
        return ApiResult.ok(settingService.testFilter(req.text()));
    }

    @GetMapping("/filter/logs")
    public ApiResult<PageResult<AdminSettingDto.FilterLog>> filterLogs(@RequestParam(required = false) Integer page, @RequestParam(required = false) Integer size) {
        return ApiResult.ok(settingService.filterLogs(page, size));
    }

    @GetMapping("/settings")
    public ApiResult<Map<String, String>> settings() {
        return ApiResult.ok(settingService.settings());
    }

    @PutMapping("/settings")
    public ApiResult<Map<String, String>> saveSettings(@Valid @RequestBody AdminSettingRequest.Settings req, HttpServletRequest http) {
        return ApiResult.ok(settingService.saveSettings(req, AdminCtx.of(http)));
    }

    @GetMapping("/audit")
    public ApiResult<PageResult<AdminSettingDto.AuditRow>> audit(@RequestParam(required = false) Integer page, @RequestParam(required = false) Integer size) {
        return ApiResult.ok(settingService.audits(page, size));
    }
}
