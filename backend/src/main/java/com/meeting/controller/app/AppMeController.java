package com.meeting.controller.app;

import java.util.List;

import com.meeting.dto.request.site.AuthRequest;
import com.meeting.dto.request.site.ProfileRequest;
import com.meeting.dto.response.site.MemberDto;
import com.meeting.service.AuthService;
import com.meeting.service.ProfileService;
import com.meeting.utils.ApiResult;
import com.meeting.utils.SessionKeys;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestAttribute;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

/** 내 정보 · 프로필 · 사진 · 알림 설정 · 비밀번호 변경 · 탈퇴 (docs/api.md 3-1 · 3-2) */
@RestController
@RequestMapping("/api/app/me")
@RequiredArgsConstructor
public class AppMeController {

    private final ProfileService profileService;
    private final AuthService authService;

    @GetMapping
    public ApiResult<MemberDto.Me> me(@RequestAttribute(SessionKeys.MEMBER_ID) String me) {
        return ApiResult.ok(profileService.me(me));
    }

    @PatchMapping("/profile")
    public ApiResult<MemberDto.Me> patch(@RequestAttribute(SessionKeys.MEMBER_ID) String me, @Valid @RequestBody ProfileRequest.Patch req) {
        return ApiResult.ok(profileService.patch(me, req));
    }

    @PostMapping("/photos")
    public ApiResult<MemberDto.Photo> addPhoto(@RequestAttribute(SessionKeys.MEMBER_ID) String me, @RequestParam("file") MultipartFile file) {
        return ApiResult.ok(profileService.addPhoto(me, file));
    }

    @DeleteMapping("/photos/{id}")
    public ApiResult<List<MemberDto.Photo>> deletePhoto(@RequestAttribute(SessionKeys.MEMBER_ID) String me, @PathVariable String id) {
        return ApiResult.ok(profileService.deletePhoto(me, id));
    }

    @PutMapping("/photos/order")
    public ApiResult<List<MemberDto.Photo>> reorder(@RequestAttribute(SessionKeys.MEMBER_ID) String me, @Valid @RequestBody ProfileRequest.PhotoOrder req) {
        return ApiResult.ok(profileService.reorder(me, req.ids()));
    }

    @PutMapping("/notify")
    public ApiResult<Void> notify(@RequestAttribute(SessionKeys.MEMBER_ID) String me, @RequestBody ProfileRequest.Notify req) {
        profileService.notify(me, req);
        return ApiResult.ok();
    }

    @PostMapping("/push-token")
    public ApiResult<Void> pushToken(@RequestAttribute(SessionKeys.MEMBER_ID) String me, @Valid @RequestBody ProfileRequest.PushToken req) {
        profileService.pushToken(me, req);
        return ApiResult.ok();
    }

    @PutMapping("/password")
    public ApiResult<Void> password(@RequestAttribute(SessionKeys.MEMBER_ID) String me, @Valid @RequestBody AuthRequest.PasswordChange req) {
        authService.changePassword(me, req);
        return ApiResult.ok();
    }

    @DeleteMapping
    public ApiResult<Void> withdraw(@RequestAttribute(SessionKeys.MEMBER_ID) String me, @Valid @RequestBody(required = false) AuthRequest.Withdraw req) {
        authService.withdraw(me, req == null ? null : req.reason());
        return ApiResult.ok();
    }
}
