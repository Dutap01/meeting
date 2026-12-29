package com.meeting.service;

import java.io.InputStream;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

import com.meeting.config.AppProperties;
import com.meeting.crypto.PasswordHasher;
import com.meeting.dto.internal.NewMember;
import com.meeting.dto.internal.ProfilePatch;
import com.meeting.repository.AdminRepository;
import com.meeting.repository.AuthRepository;
import com.meeting.repository.MemberRepository;
import com.meeting.repository.PhotoRepository;
import com.meeting.utils.Ids;
import com.meeting.utils.Times;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.core.io.ClassPathResource;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;
import tools.jackson.databind.json.JsonMapper;

/**
 * 시작할 때 계정 넣기.
 * - 운영 첫 배포: 관리자가 한 명도 없고 ADMIN_INIT_ID · ADMIN_INIT_PASSWORD 가 있으면 첫 관리자를 만든다 (만든 뒤 환경변수를 지운다).
 * - dev(app.demo-seed=true): demo-seed/accounts.json 의 임시 계정(admin · user1 · user2)을 없을 때만 넣는다. 운영에서는 절대 켜지 않는다.
 *   사진 파일은 없어서 FILE_KEY 만 자리로 넣는다 (화면에는 빈 사진).
 */
@Slf4j
@Component
@RequiredArgsConstructor
public class StartupSeed implements ApplicationRunner {

    private final AppProperties props;
    private final AdminRepository adminRepository;
    private final AuthRepository authRepository;
    private final MemberRepository memberRepository;
    private final PhotoRepository photoRepository;
    private final JsonMapper json;

    record SeedAdmin(String loginId, String password, String name, String role) {
    }

    record SeedMember(String loginId, String password, String nickname, String gender, LocalDate birth, String region, String intro,
                      List<String> interests, String job, Integer heightCm, String education, String lookingFor, Double score, Integer scoreCount) {
    }

    record Seed(List<SeedAdmin> admins, List<SeedMember> members) {
    }

    @Override
    @Transactional
    public void run(ApplicationArguments args) throws Exception {
        AppProperties.AdminInit init = props.adminInit();
        if (adminRepository.count() == 0 && init != null && notBlank(init.loginId()) && notBlank(init.password())) {
            adminRepository.insert(init.loginId(), PasswordHasher.hash(init.password()), "운영자", "ADMIN");
            log.info("첫 관리자를 만들었어요 — ADMIN_INIT_* 환경변수를 지워 주세요");
        }
        if (!props.demoSeed()) {
            return;
        }
        Seed seed;
        try (InputStream in = new ClassPathResource("demo-seed/accounts.json").getInputStream()) {
            seed = json.readValue(in, Seed.class);
        }
        for (SeedAdmin a : seed.admins()) {
            if (!adminRepository.exists(a.loginId())) {
                adminRepository.insert(a.loginId(), PasswordHasher.hash(a.password()), a.name(), a.role());
            }
        }
        for (SeedMember m : seed.members()) {
            if (authRepository.loginIdTaken(m.loginId()) || memberRepository.nicknameTaken(m.nickname(), null)) {
                continue;
            }
            String id = Ids.newId();
            memberRepository.insert(new NewMember(id, m.nickname(), m.gender(), m.birth(), null, true));
            memberRepository.updateProfile(id, new ProfilePatch(m.intro(), m.interests(), m.job(), m.heightCm(), m.education(), null,
                    null, null, null, m.lookingFor(), null, m.region(), new BigDecimal("37.556"), new BigDecimal("126.923")));
            for (int i = 0; i < 3; i++) {
                photoRepository.insert(Ids.newId(), id, "demo/" + m.loginId() + "-" + (i + 1) + ".jpg", i);
            }
            memberRepository.startReviewIfNone(id, Times.now().minusDays(1));
            memberRepository.setScore(id, m.score(), m.scoreCount() == null ? 0 : m.scoreCount());
            authRepository.insert(id, "ID", m.loginId(), PasswordHasher.hash(m.password()), null);
        }
        log.info("[dev] 임시 계정 확인 완료 (admin · user1 · user2)");
    }

    private static boolean notBlank(String s) {
        return s != null && !s.isBlank();
    }
}
