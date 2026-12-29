package com.meeting.controller.app;

import java.util.List;

import com.meeting.dto.request.site.MatchRequest;
import com.meeting.dto.response.site.MatchDto;
import com.meeting.dto.response.site.MemberDto;
import com.meeting.service.ExploreService;
import com.meeting.service.LikeService;
import com.meeting.service.RatingService;
import com.meeting.service.SafetyService;
import com.meeting.utils.ApiResult;
import com.meeting.utils.SessionKeys;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestAttribute;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/** 첫인상 평가 · 탐색 · 랜덤 · 좋아요 · 상대 프로필 · 차단 · 신고 (docs/api.md 3-3 · 3-4 · 3-6) */
@RestController
@RequestMapping("/api/app")
@RequiredArgsConstructor
public class AppMatchController {

    private final RatingService ratingService;
    private final ExploreService exploreService;
    private final LikeService likeService;
    private final SafetyService safetyService;

    @GetMapping("/ratings/todo")
    public ApiResult<List<MemberDto.Profile>> ratingTodo(@RequestAttribute(SessionKeys.MEMBER_ID) String me) {
        return ApiResult.ok(ratingService.todo(me));
    }

    @PostMapping("/ratings")
    public ApiResult<Void> rate(@RequestAttribute(SessionKeys.MEMBER_ID) String me, @Valid @RequestBody MatchRequest.Rate req) {
        ratingService.rate(me, req.target(), req.score());
        return ApiResult.ok();
    }

    @GetMapping("/explore/nearby")
    public ApiResult<List<MemberDto.Profile>> nearby(@RequestAttribute(SessionKeys.MEMBER_ID) String me) {
        return ApiResult.ok(exploreService.nearby(me));
    }

    @PostMapping("/explore/pass")
    public ApiResult<Void> pass(@RequestAttribute(SessionKeys.MEMBER_ID) String me, @Valid @RequestBody MatchRequest.Target req) {
        exploreService.pass(me, req.target());
        return ApiResult.ok();
    }

    @PostMapping("/explore/random")
    public ApiResult<MatchDto.Random> random(@RequestAttribute(SessionKeys.MEMBER_ID) String me) {
        return ApiResult.ok(exploreService.random(me));
    }

    @PostMapping("/likes")
    public ApiResult<MatchDto.LikeResult> like(@RequestAttribute(SessionKeys.MEMBER_ID) String me, @Valid @RequestBody MatchRequest.Like req) {
        return ApiResult.ok(likeService.like(me, req.target(), req.via()));
    }

    @GetMapping("/likes/incoming")
    public ApiResult<List<MatchDto.Like>> incoming(@RequestAttribute(SessionKeys.MEMBER_ID) String me) {
        return ApiResult.ok(likeService.incoming(me));
    }

    @GetMapping("/likes/outgoing")
    public ApiResult<List<MatchDto.Like>> outgoing(@RequestAttribute(SessionKeys.MEMBER_ID) String me) {
        return ApiResult.ok(likeService.outgoing(me));
    }

    @PostMapping("/likes/{id}/accept")
    public ApiResult<MatchDto.Accepted> accept(@RequestAttribute(SessionKeys.MEMBER_ID) String me, @PathVariable String id) {
        return ApiResult.ok(likeService.accept(me, id));
    }

    /** 보낸 좋아요 취소 (하트는 돌려주지 않음) */
    @DeleteMapping("/likes/{id}")
    public ApiResult<Void> cancel(@RequestAttribute(SessionKeys.MEMBER_ID) String me, @PathVariable String id) {
        likeService.cancel(me, id);
        return ApiResult.ok();
    }

    @PostMapping("/likes/{id}/decline")
    public ApiResult<Void> decline(@RequestAttribute(SessionKeys.MEMBER_ID) String me, @PathVariable String id) {
        likeService.decline(me, id);
        return ApiResult.ok();
    }

    @GetMapping("/members/{id}")
    public ApiResult<MemberDto.Profile> member(@RequestAttribute(SessionKeys.MEMBER_ID) String me, @PathVariable String id) {
        return ApiResult.ok(likeService.member(me, id));
    }

    @GetMapping("/blocks")
    public ApiResult<List<MemberDto.Profile>> blocks(@RequestAttribute(SessionKeys.MEMBER_ID) String me) {
        return ApiResult.ok(safetyService.blocks(me));
    }

    @PostMapping("/blocks")
    public ApiResult<Void> block(@RequestAttribute(SessionKeys.MEMBER_ID) String me, @Valid @RequestBody MatchRequest.Target req) {
        safetyService.block(me, req.target());
        return ApiResult.ok();
    }

    @DeleteMapping("/blocks/{target}")
    public ApiResult<Void> unblock(@RequestAttribute(SessionKeys.MEMBER_ID) String me, @PathVariable String target) {
        safetyService.unblock(me, target);
        return ApiResult.ok();
    }

    @PostMapping("/reports")
    public ApiResult<Void> report(@RequestAttribute(SessionKeys.MEMBER_ID) String me, @Valid @RequestBody MatchRequest.Report req) {
        safetyService.report(me, req);
        return ApiResult.ok();
    }
}
