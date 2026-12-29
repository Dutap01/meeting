package com.meeting.service.infra;

import com.meeting.config.AppProperties;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;

/**
 * 스토어 결제 영수증 확인 — 지급 전에 반드시 서버가 확인한다 (앱 결과만 믿지 않음).
 * 지금은 미연동: dev(app.demo-seed=true)에서만 "DEV-" 로 시작하는 영수증을 통과시킨다.
 * 본 개발: 구글 Play Developer API(purchases.products.get) · App Store Server API(거래 조회) + 환불 알림 수신.
 */
@Component
@RequiredArgsConstructor
public class ReceiptVerifier {

    private final AppProperties props;

    public boolean verify(String platform, String packId, String receipt) {
        return props.demoSeed() && receipt != null && receipt.startsWith("DEV-");
    }
}
