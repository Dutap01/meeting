package com.meeting.controller.app;

import java.util.List;

import com.meeting.dto.request.site.ChatRequest;
import com.meeting.dto.response.site.ChatDto;
import com.meeting.service.ChatService;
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
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

/** 대화방 · 메시지 · 사진/동영상 · 읽음 · 나가기 (docs/api.md 3-6) — 내가 속한 방만 */
@RestController
@RequestMapping("/api/app/rooms")
@RequiredArgsConstructor
public class AppChatController {

    private final ChatService chatService;

    @GetMapping
    public ApiResult<List<ChatDto.Room>> rooms(@RequestAttribute(SessionKeys.MEMBER_ID) String me) {
        return ApiResult.ok(chatService.rooms(me));
    }

    @GetMapping("/{id}/messages")
    public ApiResult<List<ChatDto.Message>> messages(@RequestAttribute(SessionKeys.MEMBER_ID) String me, @PathVariable String id,
                                                     @RequestParam(required = false) String before) {
        return ApiResult.ok(chatService.messages(me, id, before));
    }

    @PostMapping("/{id}/messages")
    public ApiResult<ChatDto.Sent> send(@RequestAttribute(SessionKeys.MEMBER_ID) String me, @PathVariable String id,
                                        @Valid @RequestBody ChatRequest.Send req) {
        return ApiResult.ok(chatService.send(me, id, req));
    }

    @PostMapping("/{id}/media")
    public ApiResult<ChatDto.Media> media(@RequestAttribute(SessionKeys.MEMBER_ID) String me, @PathVariable String id,
                                          @RequestParam("file") MultipartFile file) {
        return ApiResult.ok(chatService.upload(me, id, file));
    }

    @PostMapping("/{id}/read")
    public ApiResult<Void> read(@RequestAttribute(SessionKeys.MEMBER_ID) String me, @PathVariable String id) {
        chatService.read(me, id);
        return ApiResult.ok();
    }

    @PostMapping("/{id}/leave")
    public ApiResult<Void> leave(@RequestAttribute(SessionKeys.MEMBER_ID) String me, @PathVariable String id) {
        chatService.leave(me, id);
        return ApiResult.ok();
    }
}
