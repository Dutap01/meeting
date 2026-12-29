package com.meeting.service;

import java.nio.charset.StandardCharsets;
import java.time.Instant;
import java.util.Base64;
import java.util.HexFormat;

import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;

import com.meeting.config.AppProperties;
import com.meeting.crypto.PasswordHasher;
import com.meeting.dto.internal.NewMember;
import com.meeting.dto.request.site.AuthRequest;
import com.meeting.dto.response.site.AuthDto;
import com.meeting.jooq.tables.records.MemberAuthsRecord;
import com.meeting.jooq.tables.records.MembersRecord;
import com.meeting.repository.AuthRepository;
import com.meeting.repository.MemberRepository;
import com.meeting.repository.RoomRepository;
import com.meeting.service.infra.SocialVerifier;
import com.meeting.service.rule.ProfileRule;
import com.meeting.utils.ApiError;
import com.meeting.utils.DomainException;
import com.meeting.utils.Ids;
import com.meeting.utils.Times;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * 로그인 · 가입 · 비밀번호 · 탈퇴 (docs/api.md 3-1 · 06_정책 1장).
 * - 가입은 간단하게: (아이디 계정) → 약관 · 휴대폰 인증 → 닉네임 · 성별 · 생년월일. 프로필은 로그인 뒤 채운다.
 * - 가입 안 된 간편 계정은 오류 1002 + signupToken(서명된 10분짜리 · 제공자 사용자 번호를 담음).
 * - 한 휴대폰 한 계정 · 탈퇴 후 30일 재가입 제한 · 만 19세 미만 거절. 비밀번호는 해시로만.
 */
@Service
@RequiredArgsConstructor
public class AuthService {

    private static final int REJOIN_DAYS = 30;

    private final AuthRepository authRepository;
    private final MemberRepository memberRepository;
    private final RoomRepository roomRepository;
    private final TokenService tokenService;
    private final PhoneService phoneService;
    private final SocialVerifier socialVerifier;
    private final MemberViews views;
    private final AppProperties props;

    @Transactional
    public AuthDto.Login login(AuthRequest.Login req) {
        MemberAuthsRecord auth = authRepository.findByLoginId(req.loginId().trim());
        if (auth == null || !PasswordHasher.matches(req.password(), auth.getPasswordHash())) {
            throw new DomainException(ApiError.LOGIN_FAILED);
        }
        return issue(auth.getMembersId());
    }

    @Transactional
    public AuthDto.Login social(AuthRequest.Social req) {
        String uid = socialVerifier.verify(req.provider(), req.code());
        MemberAuthsRecord auth = authRepository.findSocial(req.provider(), uid);
        if (auth == null) {
            throw new DomainException(ApiError.SOCIAL_NOT_JOINED, null, new AuthDto.SignupToken(signSignup(req.provider(), uid), req.provider()));
        }
        return issue(auth.getMembersId());
    }

    private AuthDto.Login issue(String memberId) {
        MembersRecord m = memberRepository.find(memberId);
        if (m == null || "WITHDRAWN".equals(m.getStatus())) {
            throw new DomainException(ApiError.LOGIN_FAILED);
        }
        if ("BANNED".equals(m.getStatus())) {
            // 앱은 이 코드로 「영구 정지」 화면을 띄운다 (정지 SUSPENDED 는 로그인 후 4005 · 내 정보의 status · suspendedUntil)
            throw new DomainException(ApiError.BANNED);
        }
        memberRepository.touch(memberId);
        TokenService.Pair t = tokenService.issue(memberId);
        var me = views.me(m);
        return new AuthDto.Login(t.access(), t.refresh(), me, me.profileCheck().ready());
    }

    public AuthDto.Access refresh(String refreshToken) {
        String memberId = tokenService.refreshMember(refreshToken);
        if (memberId == null) {
            throw new DomainException(ApiError.AUTH_REQUIRED);
        }
        String status = memberRepository.status(memberId);
        if (!"ACTIVE".equals(status) && !"SUSPENDED".equals(status)) {
            tokenService.revokeAll(memberId);
            throw new DomainException(ApiError.AUTH_REQUIRED);
        }
        return new AuthDto.Access(tokenService.newAccess(memberId));
    }

    public AuthDto.Available nickname(String value) {
        return new AuthDto.Available(ProfileRule.nicknameOk(value) && !memberRepository.nicknameTaken(value, null));
    }

    @Transactional
    public AuthDto.Login signup(AuthRequest.Signup req) {
        if (!ProfileRule.adult(req.birth(), Times.today())) {
            throw new DomainException(ApiError.SIGNUP_UNDERAGE);
        }
        if (memberRepository.nicknameTaken(req.nickname(), null)) {
            throw new DomainException(ApiError.NICKNAME_TAKEN);
        }
        String socialUid = null;
        if ("ID".equals(req.provider())) {
            if (req.loginId() == null || req.password() == null) {
                throw new DomainException(ApiError.BAD_REQUEST, "아이디와 비밀번호를 적어 주세요", null);
            }
            if (ProfileRule.passwordProblem(req.password()) != null) {
                throw new DomainException(ApiError.PASSWORD_RULE, ProfileRule.passwordProblem(req.password()), null);
            }
            if (authRepository.loginIdTaken(req.loginId())) {
                throw new DomainException(ApiError.LOGIN_ID_TAKEN);
            }
        } else {
            socialUid = verifySignup(req.provider(), req.signupToken());
            if (authRepository.findSocial(req.provider(), socialUid) != null) {
                throw new DomainException(ApiError.BAD_REQUEST, "이미 가입한 계정이에요 — 로그인해 주세요", null);
            }
        }
        String phoneHash = phoneService.consume(req.phoneToken());
        if (memberRepository.bannedByPhone(phoneHash)) {
            throw new DomainException(ApiError.SIGNUP_BANNED);
        }
        MembersRecord prev = memberRepository.latestByPhone(phoneHash);
        if (prev != null) {
            if (!"WITHDRAWN".equals(prev.getStatus())) {
                throw new DomainException(ApiError.SIGNUP_PHONE_USED);
            }
            if (prev.getWithdrawnDttm() != null && prev.getWithdrawnDttm().isAfter(Times.now().minusDays(REJOIN_DAYS))) {
                throw new DomainException(ApiError.SIGNUP_REJOIN_LIMIT);
            }
        }
        String id = Ids.newId();
        memberRepository.insert(new NewMember(id, req.nickname(), req.gender(), req.birth(), phoneHash, true));
        authRepository.insert(id, req.provider(), "ID".equals(req.provider()) ? req.loginId() : null,
                "ID".equals(req.provider()) ? PasswordHasher.hash(req.password()) : null, socialUid);
        return issue(id);
    }

    /** 비밀번호 찾기 — 아이디 계정 + 가입한 휴대폰으로 인증해야 한다 */
    @Transactional
    public void resetPassword(AuthRequest.PasswordReset req) {
        String problem = ProfileRule.passwordProblem(req.newPassword());
        if (problem != null) {
            throw new DomainException(ApiError.PASSWORD_RULE, problem, null);
        }
        MemberAuthsRecord auth = authRepository.findByLoginId(req.loginId().trim());
        String phoneHash = phoneService.consume(req.phoneToken());
        MembersRecord m = auth == null ? null : memberRepository.find(auth.getMembersId());
        if (m == null || !phoneHash.equals(m.getPhoneHash())) {
            throw new DomainException(ApiError.PHONE_VERIFY_FAILED, "가입할 때 인증한 휴대폰이 아니에요", null);
        }
        authRepository.setPassword(m.getMembersId(), PasswordHasher.hash(req.newPassword()));
        tokenService.revokeAll(m.getMembersId());
    }

    @Transactional
    public void changePassword(String me, AuthRequest.PasswordChange req) {
        MemberAuthsRecord auth = authRepository.ofMember(me).stream().filter(a -> "ID".equals(a.getProvider())).findFirst()
                .orElseThrow(() -> new DomainException(ApiError.NOT_ID_ACCOUNT));
        if (!PasswordHasher.matches(req.current(), auth.getPasswordHash())) {
            throw new DomainException(ApiError.PASSWORD_WRONG);
        }
        String problem = ProfileRule.passwordProblem(req.next());
        if (problem != null) {
            throw new DomainException(ApiError.PASSWORD_RULE, problem, null);
        }
        if (req.current().equals(req.next())) {
            throw new DomainException(ApiError.PASSWORD_SAME);
        }
        authRepository.setPassword(me, PasswordHasher.hash(req.next()));
    }

    public void logout(String authorization, String me) {
        tokenService.revoke(authorization);
        authRepository.deletePushTokens(me);
    }

    @Transactional
    public void withdraw(String me, String reason) {
        memberRepository.withdraw(me, reason);
        authRepository.detach(me);
        authRepository.deletePushTokens(me);
        roomRepository.closeAllOf(me, "LEFT");
        tokenService.revokeAll(me);
    }

    /* ---------- 가입 토큰 (간편 로그인 → 가입 화면) : base64(provider|uid|exp).서명 ---------- */

    String signSignup(String provider, String uid) {
        String body = provider + "|" + uid + "|" + (Instant.now().getEpochSecond() + 600);
        String b64 = Base64.getUrlEncoder().withoutPadding().encodeToString(body.getBytes(StandardCharsets.UTF_8));
        return b64 + "." + hmac(b64);
    }

    String verifySignup(String provider, String token) {
        if (token == null || !token.contains(".")) {
            throw new DomainException(ApiError.AUTH_REQUIRED, "간편 로그인부터 다시 해 주세요", null);
        }
        String b64 = token.substring(0, token.indexOf('.'));
        String sig = token.substring(token.indexOf('.') + 1);
        if (!java.security.MessageDigest.isEqual(hmac(b64).getBytes(StandardCharsets.UTF_8), sig.getBytes(StandardCharsets.UTF_8))) {
            throw new DomainException(ApiError.AUTH_REQUIRED, "간편 로그인부터 다시 해 주세요", null);
        }
        String[] p = new String(Base64.getUrlDecoder().decode(b64), StandardCharsets.UTF_8).split("\\|");
        if (p.length != 3 || !p[0].equals(provider) || Long.parseLong(p[2]) < Instant.now().getEpochSecond()) {
            throw new DomainException(ApiError.AUTH_REQUIRED, "간편 로그인부터 다시 해 주세요", null);
        }
        return p[1];
    }

    private String hmac(String s) {
        try {
            Mac mac = Mac.getInstance("HmacSHA256");
            mac.init(new SecretKeySpec(("signup:" + props.encKey()).getBytes(StandardCharsets.UTF_8), "HmacSHA256"));
            return HexFormat.of().formatHex(mac.doFinal(s.getBytes(StandardCharsets.UTF_8)));
        } catch (Exception e) {
            throw new IllegalStateException(e);
        }
    }
}
