package com.meeting.config;

import lombok.RequiredArgsConstructor;
import org.springframework.context.annotation.Configuration;
import org.springframework.web.servlet.config.annotation.CorsRegistry;
import org.springframework.web.servlet.config.annotation.InterceptorRegistry;
import org.springframework.web.servlet.config.annotation.WebMvcConfigurer;

/** MVC 설정 — 앱 토큰 검사 · 관리자 세션 검사 · CORS(app.cors-origins 에 적은 주소만) */
@Configuration
@RequiredArgsConstructor
public class WebConfig implements WebMvcConfigurer {

    private final AppAuthInterceptor appAuthInterceptor;
    private final AdminAuthInterceptor adminAuthInterceptor;
    private final AppProperties props;

    @Override
    public void addInterceptors(InterceptorRegistry registry) {
        registry.addInterceptor(appAuthInterceptor)
                .addPathPatterns("/api/app/**")
                // 로그인 전에 쓰는 것 — 로그인 · 가입 · 휴대폰 인증 · 비밀번호 찾기 · 설정값 · 이벤트 배너 · 자주 묻는 질문
                .excludePathPatterns("/api/app/auth/**", "/api/app/config", "/api/app/events", "/api/app/faqs");
        registry.addInterceptor(adminAuthInterceptor)
                .addPathPatterns("/api/admin/**")
                .excludePathPatterns("/api/admin/auth/login");
    }

    @Override
    public void addCorsMappings(CorsRegistry registry) {
        if (props.corsOrigins() == null || props.corsOrigins().isBlank()) {
            return; // 같은 주소만 (vite 프록시 · 배포 시 한 도메인)
        }
        registry.addMapping("/api/**")
                .allowedOrigins(props.corsOrigins().split("\\s*,\\s*"))
                .allowedMethods("GET", "POST", "PUT", "PATCH", "DELETE")
                .allowCredentials(true);
    }
}
