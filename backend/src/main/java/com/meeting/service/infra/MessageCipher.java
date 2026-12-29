package com.meeting.service.infra;

import javax.crypto.SecretKey;

import com.meeting.config.AppProperties;
import com.meeting.crypto.SecretBox;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Component;

/**
 * 메시지 본문 암호화 — APP_ENC_KEY(AES-256-GCM · SecretBox). 키가 없거나 틀리면 서버가 뜨지 않는다 (평문 저장 막기).
 * 운영자도 DB 를 바로 열어 대화를 읽을 수 없고, 신고 근거로 붙은 메시지만 관리자 화면에서 풀어 본다 (열람 기록).
 */
@Slf4j
@Component
public class MessageCipher {

    private final SecretKey key;

    public MessageCipher(AppProperties props) {
        this.key = SecretBox.key(props.encKey());
    }

    public String seal(String plain) {
        return plain == null ? null : SecretBox.encrypt(key, plain);
    }

    /** 못 풀면 안내 문장 (키가 바뀌었거나 손상) */
    public String open(String stored) {
        if (stored == null) {
            return null;
        }
        try {
            return SecretBox.decrypt(key, stored);
        } catch (Exception e) {
            log.warn("메시지 복호화 실패");
            return "(읽을 수 없는 메시지)";
        }
    }
}
