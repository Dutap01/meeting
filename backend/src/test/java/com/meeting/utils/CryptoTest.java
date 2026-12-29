package com.meeting.utils;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNotEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

import java.util.Base64;

import javax.crypto.SecretKey;

import com.meeting.crypto.PasswordHasher;
import com.meeting.crypto.SecretBox;
import org.junit.jupiter.api.Test;

/** 비밀번호 해시 · 메시지 암호화 · id — 평문이 남지 않는지 */
class CryptoTest {

    @Test
    void 비밀번호는_해시로만() {
        String h = PasswordHasher.hash("meeting2027");
        assertFalse(h.contains("meeting2027"));
        assertTrue(PasswordHasher.matches("meeting2027", h));
        assertFalse(PasswordHasher.matches("meeting2028", h));
        assertNotEquals(h, PasswordHasher.hash("meeting2027"));
        assertFalse(PasswordHasher.matches("x", "형식이-틀림"));
    }

    @Test
    void 메시지_암호화() throws Exception {
        SecretKey key = SecretBox.key(Base64.getEncoder().encodeToString(new byte[32]));
        String enc = SecretBox.encrypt(key, "안녕하세요");
        assertFalse(enc.contains("안녕"));
        assertEquals("안녕하세요", SecretBox.decrypt(key, enc));
        assertThrows(IllegalArgumentException.class, () -> SecretBox.key(""));
    }

    @Test
    void id_는_UUIDv7() {
        String a = Ids.newId();
        assertEquals('7', a.charAt(14));
        assertNotEquals(a, Ids.newId());
    }
}
