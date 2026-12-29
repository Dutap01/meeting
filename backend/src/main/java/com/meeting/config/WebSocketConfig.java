package com.meeting.config;

import java.security.Principal;

import com.meeting.service.TokenService;
import lombok.RequiredArgsConstructor;
import org.springframework.context.annotation.Configuration;
import org.springframework.messaging.Message;
import org.springframework.messaging.MessageChannel;
import org.springframework.messaging.simp.config.ChannelRegistration;
import org.springframework.messaging.simp.config.MessageBrokerRegistry;
import org.springframework.messaging.simp.stomp.StompCommand;
import org.springframework.messaging.simp.stomp.StompHeaderAccessor;
import org.springframework.messaging.support.ChannelInterceptor;
import org.springframework.messaging.support.MessageHeaderAccessor;
import org.springframework.web.socket.config.annotation.EnableWebSocketMessageBroker;
import org.springframework.web.socket.config.annotation.StompEndpointRegistry;
import org.springframework.web.socket.config.annotation.WebSocketMessageBrokerConfigurer;

/**
 * 실시간 대화 — /ws (STOMP). CONNECT 때 Authorization: Bearer 접근 토큰으로 회원을 정한다.
 * 앱 구독: /user/queue/messages (새 메시지 · 읽음) · /user/queue/notify (새 알림 수 · 좋아요 · OK).
 * 보내기는 REST(POST /api/app/rooms/{id}/messages)로 — 서버가 금지어 검사 뒤 상대에게 밀어 준다 (RealtimeService).
 * 서버를 여러 대 띄우면 브로커를 Redis(또는 외부 STOMP 브로커)로 바꾼다.
 */
@Configuration
@EnableWebSocketMessageBroker
@RequiredArgsConstructor
public class WebSocketConfig implements WebSocketMessageBrokerConfigurer {

    private final TokenService tokenService;

    @Override
    public void registerStompEndpoints(StompEndpointRegistry registry) {
        registry.addEndpoint("/ws");
    }

    @Override
    public void configureMessageBroker(MessageBrokerRegistry registry) {
        registry.enableSimpleBroker("/queue");
        registry.setUserDestinationPrefix("/user");
    }

    @Override
    public void configureClientInboundChannel(ChannelRegistration registration) {
        registration.interceptors(new ChannelInterceptor() {
            @Override
            public Message<?> preSend(Message<?> message, MessageChannel channel) {
                StompHeaderAccessor acc = MessageHeaderAccessor.getAccessor(message, StompHeaderAccessor.class);
                if (acc != null && StompCommand.CONNECT.equals(acc.getCommand())) {
                    String memberId = tokenService.accessMember(acc.getFirstNativeHeader("Authorization"));
                    if (memberId == null) {
                        throw new IllegalArgumentException("로그인이 필요해요");
                    }
                    Principal p = () -> memberId;
                    acc.setUser(p);
                }
                return message;
            }
        });
    }
}
