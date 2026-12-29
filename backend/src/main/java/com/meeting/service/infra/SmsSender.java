package com.meeting.service.infra;

import com.meeting.config.AppProperties;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Component;

/**
 * 인증 문자 보내기 — 지금은 미연동. 본 개발: 본인확인 서비스(PASS · NICE 등) 또는 문자 발송 업체 API.
 * dev(app.demo-seed=true)에서만 서버 기록에 인증번호를 남겨 화면 흐름을 확인한다 — 운영에서는 남기지 않는다.
 */
@Slf4j
@Component
@RequiredArgsConstructor
public class SmsSender {

    private final AppProperties props;

    public void sendCode(String phone, String code) {
        if (props.demoSeed()) {
            log.info("[문자 · 개발용] {}****{} 인증번호 {}", phone.substring(0, 3), phone.substring(phone.length() - 4), code);
        } else {
            log.warn("[문자 · 미연동] 발송 업체가 정해지지 않았어요");
        }
    }
}
