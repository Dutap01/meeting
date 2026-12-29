package com.meeting.controller.app;

import java.util.List;

import com.meeting.dto.request.site.ShopRequest;
import com.meeting.dto.request.site.SupportRequest;
import com.meeting.dto.response.site.ShopDto;
import com.meeting.dto.response.site.SupportDto;
import com.meeting.service.AppConfigService;
import com.meeting.service.NotificationService;
import com.meeting.service.SupportService;
import com.meeting.service.WalletService;
import com.meeting.service.rule.QuotaRule;
import com.meeting.utils.ApiResult;
import com.meeting.utils.SessionKeys;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestAttribute;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/** 사용량 · 충전 · 알림 · 공지 · 자주 묻는 질문 · 1:1 문의 · 설정값 · 이벤트 배너 (docs/api.md 3-5 · 3-7 · 3-8) */
@RestController
@RequestMapping("/api/app")
@RequiredArgsConstructor
public class AppSupportController {

    private final WalletService walletService;
    private final NotificationService notificationService;
    private final SupportService supportService;
    private final AppConfigService appConfigService;

    @GetMapping("/quota")
    public ApiResult<QuotaRule.Quota> quota(@RequestAttribute(SessionKeys.MEMBER_ID) String me) {
        return ApiResult.ok(walletService.quota(me));
    }

    @GetMapping("/shop/packs")
    public ApiResult<List<ShopDto.Pack>> packs() {
        return ApiResult.ok(walletService.packs());
    }

    @PostMapping("/shop/purchase")
    public ApiResult<QuotaRule.Quota> purchase(@RequestAttribute(SessionKeys.MEMBER_ID) String me, @Valid @RequestBody ShopRequest.Purchase req) {
        return ApiResult.ok(walletService.purchase(me, req));
    }

    @GetMapping("/notifications")
    public ApiResult<SupportDto.Notifications> notifications(@RequestAttribute(SessionKeys.MEMBER_ID) String me) {
        return ApiResult.ok(notificationService.list(me));
    }

    @PostMapping("/notifications/seen")
    public ApiResult<Void> seen(@RequestAttribute(SessionKeys.MEMBER_ID) String me) {
        notificationService.seen(me);
        return ApiResult.ok();
    }

    @GetMapping("/notices")
    public ApiResult<List<SupportDto.Notice>> notices(@RequestAttribute(SessionKeys.MEMBER_ID) String me) {
        return ApiResult.ok(supportService.notices(me));
    }

    @GetMapping("/notices/{id}")
    public ApiResult<SupportDto.Notice> notice(@RequestAttribute(SessionKeys.MEMBER_ID) String me, @PathVariable String id) {
        return ApiResult.ok(supportService.openNotice(me, id));
    }

    @GetMapping("/faqs")
    public ApiResult<List<SupportDto.Faq>> faqs() {
        return ApiResult.ok(supportService.faqs());
    }

    @GetMapping("/inquiries")
    public ApiResult<List<SupportDto.Inquiry>> inquiries(@RequestAttribute(SessionKeys.MEMBER_ID) String me) {
        return ApiResult.ok(supportService.myInquiries(me));
    }

    @PostMapping("/inquiries")
    public ApiResult<SupportDto.Inquiry> ask(@RequestAttribute(SessionKeys.MEMBER_ID) String me, @Valid @RequestBody SupportRequest.Ask req) {
        return ApiResult.ok(supportService.ask(me, req));
    }

    @GetMapping("/config")
    public ApiResult<SupportDto.Config> config() {
        return ApiResult.ok(appConfigService.config());
    }

    @GetMapping("/events")
    public ApiResult<List<SupportDto.Event>> events() {
        return ApiResult.ok(appConfigService.events());
    }
}
