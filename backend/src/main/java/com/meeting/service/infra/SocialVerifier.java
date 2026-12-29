package com.meeting.service.infra;

import com.meeting.config.AppProperties;
import com.meeting.utils.ApiError;
import com.meeting.utils.DomainException;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;

/**
 * 간편 로그인 확인 — 앱이 받은 인가 코드(또는 애플 identity token)를 제공자에게 확인해 사용자 번호를 얻는다.
 * 지금은 미연동: dev(app.demo-seed=true)에서만 code 가 "dev:사용자번호" 이면 그대로 통과시켜 흐름을 확인한다.
 * 본 개발: 카카오 · 네이버 · 구글 토큰 API, 애플은 identity token(JWT) 서명 검증.
 */
@Component
@RequiredArgsConstructor
public class SocialVerifier {

    private final AppProperties props;

    /** 제공자 사용자 번호 */
    public String verify(String provider, String code) {
        if (props.demoSeed() && code != null && code.startsWith("dev:") && code.length() > 4) {
            return code.substring(4);
        }
        throw new DomainException(ApiError.SERVER, "간편 로그인은 아직 연결되지 않았어요", null);
    }
}
