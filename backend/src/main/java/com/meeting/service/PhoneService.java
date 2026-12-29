package com.meeting.service;

import com.meeting.jooq.tables.records.PhoneVerificationsRecord;
import com.meeting.repository.AuthRepository;
import com.meeting.service.infra.SmsSender;
import com.meeting.utils.ApiError;
import com.meeting.utils.DomainException;
import com.meeting.utils.Hashes;
import com.meeting.utils.Times;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * 휴대폰 인증 — 6자리 코드(3분 · 5번까지) → phoneToken(10분 · 한 번). 번호는 해시로만 저장한다.
 * 같은 번호는 10분에 5번까지 보낸다 (문자 폭탄 막기). 본 개발: 본인확인 서비스로 바꾸면 이 서비스만 고친다.
 */
@Service
@RequiredArgsConstructor
public class PhoneService {

    private static final int MAX_TRIES = 5;
    private static final int MAX_SEND_10MIN = 5;

    private final AuthRepository authRepository;
    private final SmsSender smsSender;

    public static String digits(String phone) {
        return phone == null ? "" : phone.replaceAll("\\D", "");
    }

    public static String hash(String phone) {
        return Hashes.sha256("phone:" + digits(phone));
    }

    @Transactional
    public void send(String phone) {
        String ph = hash(phone);
        if (authRepository.countSentSince(ph, Times.now().minusMinutes(10)) >= MAX_SEND_10MIN) {
            throw new DomainException(ApiError.PHONE_TOO_MANY);
        }
        String code = Hashes.sixDigits();
        authRepository.insertVerification(ph, Hashes.sha256(ph + ":" + code), Times.now().plusMinutes(3));
        smsSender.sendCode(digits(phone), code);
    }

    @Transactional(noRollbackFor = DomainException.class)
    public String verify(String phone, String code) {
        String ph = hash(phone);
        PhoneVerificationsRecord v = authRepository.latestVerification(ph);
        if (v == null || v.getVerifiedDttm() != null || v.getExpireDttm().isBefore(Times.now()) || v.getTries() >= MAX_TRIES) {
            throw new DomainException(ApiError.PHONE_VERIFY_FAILED);
        }
        if (!v.getCodeHash().equals(Hashes.sha256(ph + ":" + code))) {
            authRepository.incTries(v.getPhoneVerificationsId());
            throw new DomainException(ApiError.PHONE_VERIFY_FAILED);
        }
        String token = Hashes.randomToken();
        authRepository.markVerified(v.getPhoneVerificationsId(), Hashes.sha256(token));
        return token;
    }

    /** phoneToken → 번호 해시 (한 번 쓰면 끝) */
    public String consume(String phoneToken) {
        String ph = authRepository.consumePhoneToken(Hashes.sha256(phoneToken), Times.now().minusMinutes(10));
        if (ph == null) {
            throw new DomainException(ApiError.PHONE_VERIFY_FAILED);
        }
        return ph;
    }
}
