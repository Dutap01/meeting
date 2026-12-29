package com.meeting.crypto;

import java.nio.ByteBuffer;
import java.nio.charset.StandardCharsets;
import java.security.SecureRandom;
import java.util.Base64;

import javax.crypto.Cipher;
import javax.crypto.SecretKey;
import javax.crypto.spec.GCMParameterSpec;
import javax.crypto.spec.SecretKeySpec;

/**
 * 저장 암호화 공용 — AES-256-GCM · IV 12바이트(매번 새로) · 태그 128비트.
 * 저장 형식: base64(IV + 암호문·태그). 대화 메시지 본문(MESSAGES.BODY_ENC)을 이 형식으로 저장한다.
 * 키는 APP_ENC_KEY (base64 32바이트 · backend/.db.env · git 제외) — 키를 바꾸면 이전 메시지를 못 푼다.
 */
public final class SecretBox {

    private static final String ALG = "AES/GCM/NoPadding";
    private static final int IV_BYTES = 12;
    private static final int TAG_BITS = 128;
    private static final SecureRandom RANDOM = new SecureRandom();

    private SecretBox() {
    }

    /** base64 32바이트 키 → AES 키. 비었거나 형식이 틀리면 IllegalArgumentException (한국어 이유) */
    public static SecretKey key(String base64Key) {
        if (base64Key == null || base64Key.isBlank()) {
            throw new IllegalArgumentException("APP_ENC_KEY 가 없어요");
        }
        byte[] raw;
        try {
            raw = Base64.getDecoder().decode(base64Key.trim());
        } catch (IllegalArgumentException e) {
            throw new IllegalArgumentException("APP_ENC_KEY 가 base64 가 아니에요");
        }
        if (raw.length != 32) {
            throw new IllegalArgumentException("APP_ENC_KEY 길이가 " + raw.length + "바이트예요 — 32바이트(base64)여야 해요");
        }
        return new SecretKeySpec(raw, "AES");
    }

    public static String encrypt(SecretKey key, String plain) {
        try {
            byte[] iv = new byte[IV_BYTES];
            RANDOM.nextBytes(iv);
            Cipher c = Cipher.getInstance(ALG);
            c.init(Cipher.ENCRYPT_MODE, key, new GCMParameterSpec(TAG_BITS, iv));
            byte[] ct = c.doFinal(plain.getBytes(StandardCharsets.UTF_8));
            return Base64.getEncoder().encodeToString(ByteBuffer.allocate(iv.length + ct.length).put(iv).put(ct).array());
        } catch (Exception e) {
            throw new IllegalStateException("암호화 실패", e);
        }
    }

    /** 풀지 못하면 예외 (키가 바뀌었거나 값이 손상됨) */
    public static String decrypt(SecretKey key, String stored) throws Exception {
        byte[] all = Base64.getDecoder().decode(stored);
        Cipher c = Cipher.getInstance(ALG);
        c.init(Cipher.DECRYPT_MODE, key, new GCMParameterSpec(TAG_BITS, all, 0, IV_BYTES));
        return new String(c.doFinal(all, IV_BYTES, all.length - IV_BYTES), StandardCharsets.UTF_8);
    }
}
