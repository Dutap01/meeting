package com.meeting.controller.admin;

import java.util.List;

import com.meeting.dto.internal.AdminCtx;
import com.meeting.dto.request.admin.content.AdminContentRequest;
import com.meeting.dto.response.admin.content.AdminContentDto;
import com.meeting.service.admin.AdminContentService;
import com.meeting.utils.ApiResult;
import com.meeting.utils.PageResult;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

/** 이벤트 배너(W-09) · 공지사항(W-10) · 1:1 문의(W-11) */
@RestController
@RequestMapping("/api/admin")
@RequiredArgsConstructor
public class AdminContentController {

    private final AdminContentService contentService;

    @GetMapping("/events")
    public ApiResult<List<AdminContentDto.Event>> events() {
        return ApiResult.ok(contentService.events());
    }

    @PostMapping("/events")
    public ApiResult<AdminContentDto.Event> createEvent(@Valid @RequestBody AdminContentRequest.Event req, HttpServletRequest http) {
        return ApiResult.ok(contentService.saveEvent(null, req, AdminCtx.of(http)));
    }

    @PutMapping("/events/{id}")
    public ApiResult<AdminContentDto.Event> updateEvent(@PathVariable String id, @Valid @RequestBody AdminContentRequest.Event req, HttpServletRequest http) {
        return ApiResult.ok(contentService.saveEvent(id, req, AdminCtx.of(http)));
    }

    @PutMapping("/events/{id}/shown")
    public ApiResult<Void> showEvent(@PathVariable String id, @RequestBody AdminContentRequest.Shown req, HttpServletRequest http) {
        contentService.showEvent(id, req.shown(), AdminCtx.of(http));
        return ApiResult.ok();
    }

    @PutMapping("/events/order")
    public ApiResult<Void> orderEvents(@Valid @RequestBody AdminContentRequest.Order req, HttpServletRequest http) {
        contentService.reorderEvents(req.ids(), AdminCtx.of(http));
        return ApiResult.ok();
    }

    @DeleteMapping("/events/{id}")
    public ApiResult<Void> deleteEvent(@PathVariable String id, HttpServletRequest http) {
        contentService.deleteEvent(id, AdminCtx.of(http));
        return ApiResult.ok();
    }

    @GetMapping("/notices")
    public ApiResult<List<AdminContentDto.Notice>> notices() {
        return ApiResult.ok(contentService.notices());
    }

    @PostMapping("/notices")
    public ApiResult<AdminContentDto.Notice> createNotice(@Valid @RequestBody AdminContentRequest.Notice req, HttpServletRequest http) {
        return ApiResult.ok(contentService.saveNotice(null, req, AdminCtx.of(http)));
    }

    @PutMapping("/notices/{id}")
    public ApiResult<AdminContentDto.Notice> updateNotice(@PathVariable String id, @Valid @RequestBody AdminContentRequest.Notice req, HttpServletRequest http) {
        return ApiResult.ok(contentService.saveNotice(id, req, AdminCtx.of(http)));
    }

    @DeleteMapping("/notices/{id}")
    public ApiResult<Void> deleteNotice(@PathVariable String id, HttpServletRequest http) {
        contentService.deleteNotice(id, AdminCtx.of(http));
        return ApiResult.ok();
    }

    @GetMapping("/inquiries")
    public ApiResult<PageResult<AdminContentDto.Inquiry>> inquiries(@RequestParam(required = false) String status,
                                                                    @RequestParam(required = false) Integer page, @RequestParam(required = false) Integer size) {
        return ApiResult.ok(contentService.inquiries(status, page, size));
    }

    @PostMapping("/inquiries/{id}/answer")
    public ApiResult<Void> answer(@PathVariable String id, @Valid @RequestBody AdminContentRequest.Answer req, HttpServletRequest http) {
        contentService.answer(id, req.answer(), AdminCtx.of(http));
        return ApiResult.ok();
    }
}
