package com.meeting.service.admin;

import java.util.Map;

import com.meeting.crypto.PasswordHasher;
import com.meeting.dto.request.admin.auth.AdminAuthRequest;
import com.meeting.jooq.tables.records.AdminsRecord;
import com.meeting.repository.AdminRepository;
import com.meeting.utils.ApiError;
import com.meeting.utils.Audit;
import com.meeting.utils.DomainException;
import com.meeting.utils.SessionKeys;
import com.meeting.utils.Times;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpSession;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * 관리자 로그인 (W-01) — 비밀번호 해시 비교 · 5번 틀리면 10분 잠금 · 로그인 성공/실패 기록 · 세션 고정 공격 막기(세션 id 바꿈).
 * 2단계 인증(OTP)은 본 개발에서 더한다.
 */
@Service
@RequiredArgsConstructor
public class AdminAuthService {

    private static final int MAX_FAIL = 5;

    private final AdminRepository adminRepository;

    @Transactional(noRollbackFor = DomainException.class)
    public Map<String, String> login(AdminAuthRequest.Login req, HttpServletRequest http) {
        AdminsRecord a = adminRepository.findByLoginId(req.loginId().trim());
        String ip = Audit.ip(http);
        if (a == null) {
            throw new DomainException(ApiError.LOGIN_FAILED);
        }
        if (a.getLockedUntil() != null && a.getLockedUntil().isAfter(Times.now())) {
            throw new DomainException(ApiError.ADMIN_LOCKED);
        }
        if (!PasswordHasher.matches(req.password(), a.getPasswordHash())) {
            int fails = a.getFailCount() + 1;
            adminRepository.loginFail(a.getAdminsId(), fails >= MAX_FAIL ? 0 : fails, fails >= MAX_FAIL ? Times.now().plusMinutes(10) : null);
            adminRepository.audit(a.getAdminsId(), Audit.LOGIN_FAIL, null, null, null, ip);
            throw new DomainException(fails >= MAX_FAIL ? ApiError.ADMIN_LOCKED : ApiError.LOGIN_FAILED);
        }
        adminRepository.loginOk(a.getAdminsId());
        adminRepository.audit(a.getAdminsId(), Audit.LOGIN, null, null, null, ip);
        http.getSession(true);
        http.changeSessionId();
        HttpSession s = http.getSession();
        s.setAttribute(SessionKeys.ADMIN_ID, a.getAdminsId());
        s.setAttribute(SessionKeys.ADMIN_NAME, a.getName());
        s.setAttribute(SessionKeys.ADMIN_ROLE, a.getRole());
        return Map.of("name", a.getName(), "role", a.getRole());
    }

    public Map<String, String> me(HttpSession s) {
        return Map.of("name", (String) s.getAttribute(SessionKeys.ADMIN_NAME), "role", (String) s.getAttribute(SessionKeys.ADMIN_ROLE));
    }

    public void logout(HttpServletRequest http) {
        HttpSession s = http.getSession(false);
        if (s != null) {
            s.invalidate();
        }
    }
}
