# meeting

소개팅 앱 — iOS · Android 앱 · 관리자 웹 · 서버

**도메인: https://meeting-tap.pages.dev** (프로토타입 화면 — `/` 시연 홈 · `/admin` 관리자 · `/app/` 앱 웹 화면)

| 폴더 | 내용 |
|---|---|
| `app/` | 앱 — React Native (Expo) + TypeScript |
| `frontend/` | 관리자 웹 — React + TypeScript + Vite |
| `shared/` | app · frontend 공통 타입 · 상수 · 예시 데이터 |
| `backend/` | 서버 — Spring Boot 4 (Java 21 · jOOQ · Flyway · MariaDB) · 패키지 `com.meeting` · **코드만 있고 앱 · 관리자 웹과 미연동** (docs/api.md 6장) |
| `setting-script/` | 개발 환경 설치 스크립트 |
| `docs/` | 요구사항 · 분석 · 제안 · 정책 문서 ([docs/README.md](docs/README.md)) |

## 개발 환경
```bash
./run_docker.sh        # 개발 컨테이너 준비
./run_docker.sh dev    # + Redis · MariaDB · 백엔드 · 관리자 웹 실행
```
비밀값(DB 접속 · 암호화 키)은 `backend/.db.env` 에만 둔다 — git 에 올리지 않는다.

## 배포 (프로토타입 화면)
`main` 에 푸시하면 GitHub Actions(`.github/workflows/deploy.yml`)가 검사 뒤 화면을 Cloudflare Pages 에 올린다.
- 검사 (모든 브랜치 · PR): 셸 스크립트 문법 · `docker-compose.yml` · 백엔드 테스트 · 관리자 웹 빌드 · 앱 타입 검사
- 배포 (`main` 만): 앱 웹 화면(`app` → `npm run export:web`) + 관리자 웹 빌드 + 화면명세서 · 스타일가이드(`frontend/assets`) → Cloudflare Pages 프로젝트 `meeting-tap` (https://meeting-tap.pages.dev)
- 필요한 GitHub Secrets: `CLOUDFLARE_API` (API 토큰 — 권한: 계정 · Cloudflare Pages · 편집) · `CLOUDFLARE_ID` (계정 ID)
- 백엔드는 미연동이라 배포하지 않는다 (`docker-compose.yml` 은 백엔드까지 서버에 붙일 때용)
- 화면은 브라우저 저장소(mock)로 돌고 임시 계정이 보이는 상태다 — 실제 개인정보를 넣지 않는다
