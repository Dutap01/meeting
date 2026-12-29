# API 초안

> 작성 2026-12-24 · **초안** — 프로토타입(서버 없이 예시 데이터)이 쓰는 데이터와 동작을 기준으로, Spring Boot 서버를 붙일 때의 API 를 정리했다.
> 화면: `frontend/assets/화면명세서.html` · 규칙: [06_정책.md](06_정책.md) · 타입 원본: `shared/types` · 지금 예시 동작: `app/src/stores/useDataStore.ts` · `frontend/src/stores/*`
> **서버 코드: `backend/` (2026-12-24 · 미연동)** — 이 문서의 API 를 Spring Boot 로 만들어 두었다. 앱 · 관리자 웹은 아직 연결하지 않았다 (6장).
> 서버 구현 때 이 문서를 고치고, 화면이 바뀌면 함께 고친다.

## 1. 공통

| 항목 | 규칙 |
|---|---|
| 주소 | 앱 `/api/app/**` · 관리자 `/api/admin/**` · 실시간 `/ws` (WebSocket · STOMP) |
| 인증 | 앱: 로그인 시 접근 토큰(짧게) + 갱신 토큰 · `Authorization: Bearer` / 관리자: 세션(2시간) + 2단계 인증 【본 개발】 |
| 응답 | 모두 `{ "errorCode": 0, "errorMessage": null, "data": … }` (`ApiResult.ok / fail`). 실패는 errorCode ≠ 0 |
| 시간 | ISO-8601 문자열 (`2026-12-24T09:30:00+09:00`) |
| 목록 | `?page=0&size=20` → `{ items, page, size, total }` |
| 소유자 검사 | 모든 앱 API 는 서버가 **로그인한 회원 본인 / 자기가 속한 대화방**인지 검사한다 |
| 삭제 | 지우지 않고 `active=false` · 상태값으로 (탈퇴 회원 파기는 정책 기간 뒤 배치) |
| 다른 회원 정보 | 닉네임 · 나이 · 거리 구간 · 프로필만. **실명 · 정확 위치 · 접속 중 여부 · 첫인상 점수는 내려 주지 않는다** |

### 오류 코드 (초안)
| 코드 | 뜻 | 앱 처리 |
|---|---|---|
| 0 | 성공 | — |
| 1001 | 로그인 필요 · 토큰 만료 | 갱신 → 실패 시 로그인 |
| 1002 | 가입 안 된 간편 계정 | 회원가입으로 이동 (`data.signupToken`) |
| 1003 | 닉네임 중복 | 입력 칸 안내 |
| 1004 | 아이디 · 비밀번호가 맞지 않음 · 비밀번호 규칙 위반 · 같은 비밀번호 | 입력 칸 안내 |
| 1005 | 휴대폰 인증 실패 · 시간 지남 · 요청 너무 많음 | 다시 인증 |
| 1006 | 가입 불가 (만 19세 미만 · 탈퇴 후 30일 · 이미 가입한 번호 · **영구 정지된 번호**) | 안내 |
| 1007 | 아이디 중복 | 입력 칸 안내 |
| 1008 | 간편 로그인 계정이라 비밀번호 없음 | 안내 |
| 2001 | 프로필 미완성 (`NEED_PROFILE`) | 프로필 수정 화면으로 |
| 2002 | 첫인상 평가 중 | 평가 중 안내 |
| 2003 | 사용량 없음 (`NO_QUOTA`) | 충전 화면으로 |
| 2004 | 이미 좋아요를 보냄 | 안내 |
| 2005 | 만날 수 없는 회원 (정지 · 차단 · 같은 성별) | 카드 넘김 |
| 2006 | 결제 확인 실패 (영수증) | 다시 시도 · 고객센터 |
| 2007 | 사진 수 (3~6장) | 안내 |
| 2008 | 올릴 수 없는 파일 (형식 · 용량) | 안내 |
| 3001 | 금지어로 막힘 (`BLOCKED_WORD` · `data` = 걸린 규칙) | 입력 칸 안내 · 보내지 않음 |
| 3002 | 끝난 대화방 (나감 · 차단 · 닫힘) | 입력 막기 |
| 4000 | 입력값 검사 (`data.field` = 칸 이름) | 입력 칸 안내 |
| 4003 | 권한 없음 (관리자 역할) | 안내 |
| 4004 | 없음 (남의 대화방 · 지운 글도 이 번호) | 안내 |
| 4005 | 정지된 계정 — 내 정보 보기 · 고객센터만 됨 (`/me` 의 `status` · `suspendedUntil`) | 「이용 정지」 화면 (고객센터 문의 · 로그아웃) |
| 4007 | 영구 정지된 계정 — 로그인 · 모든 요청 거절 | 「영구 정지」 화면 (로그아웃만) |
| 4006 | 관리자 로그인 5번 실패 — 10분 잠금 | 안내 |
| 9000 | 서버 오류 | 다시 시도 |

## 2. 데이터 (응답 모양)

```ts
// 내 정보 · 다른 회원 (다른 회원에게는 score · scoreCount · status · online · loginId 를 빼고 준다)
Member {
  id, nickname, gender: 'M'|'F', age, region, distanceKm /* 구간으로 바꿔 표시 */,
  intro, interests: string[], photos: Photo[], job?, heightCm?, education?, mbti?,
  drinking?, smoking?, religion?, lookingFor?: 'SERIOUS'|'FRIEND_FIRST'|'CASUAL',
  prompts?: { q, a }[], verified?: { phone, photo },
  score?, scoreCount?, reviewUntil?,            // 본인에게만
  status: 'ACTIVE'|'SUSPENDED'|'BANNED'|'WITHDRAWN', joinedAt, lastActiveAt
}
Photo { id, url, order }                          // url = 시간 제한 주소
LikeRequest { id, from, to, via: 'NEARBY'|'RANDOM', status: 'PENDING'|'ACCEPTED'|'DECLINED'|'CANCELED', createdAt, respondedAt? }
Match (대화방) { id, type: 'NEARBY'|'RANDOM', memberIds, status: 'ACTIVE'|'LEFT'|'CLOSED_BY_ADMIN', leftBy?, createdAt, lastMessageAt, unread }
Message { id, roomId, senderId, kind: 'TEXT'|'IMAGE'|'VIDEO'|'SYSTEM', text?, media?: { url, thumbUrl, durationSec? }, sentAt, read }
Quota { freeLikes, hearts, likesLeft, freeRandom, tickets, randomLeft }   // likesLeft = freeLikes + hearts
Pack { id, kind: 'hearts'|'random', amount, price, tag?, active }
Notification { id, kind, title, body, at, isNew, todo?, link: { screen, params } }
Notice { id, tag: '공지'|'이벤트'|'업데이트'|'점검', title, body, at, pinned? }
EventBanner { id, title, sub, emoji? /* 쓰지 않음 — 화면은 이모지 없이 */, imageUrl /* 프로토타입은 colors */, link: 'NONE'|'Shop'|'Notice'|'Rate'|'Explore'|'Likes'|'EditProfile'|'Support', startDate?, endDate?, active, order }
Inquiry { id, category, title, body, at, status: 'WAIT'|'DONE', answer?, answeredAt? }
Report { id, reporterId, targetId, roomId?, reason, detail, evidence: Message[], status: 'PENDING'|'RESOLVED'|'DISMISSED', createdAt, handledBy?, memo? }
```

## 3. 앱 API

### 3-1 로그인 · 가입 (A-01 · A-02)
| 메서드 | 주소 | 하는 일 | 보냄 → 받음 |
|---|---|---|---|
| POST | `/api/app/auth/login` | 아이디 로그인 | `{ loginId, password }` → `{ accessToken, refreshToken, member, profileReady }` |
| POST | `/api/app/auth/social` | 카카오 · 네이버 · 구글 · 애플 로그인 | `{ provider, code }` → 가입돼 있으면 로그인과 같음 · 아니면 **1002** + `signupToken` |
| POST | `/api/app/auth/refresh` | 토큰 갱신 | `{ refreshToken }` → `{ accessToken }` |
| POST | `/api/app/auth/phone/send` · `/verify` | 휴대폰 인증 (문자) | `{ phone }` / `{ phone, code }` → `{ phoneToken }` |
| GET | `/api/app/auth/nickname?value=` | 닉네임 중복 확인 | → `{ available }` |
| POST | `/api/app/auth/signup` | 가입 (간단) | `{ provider, loginId?, password?, signupToken?, phoneToken, agree: { terms, privacy, location, marketing? }, nickname, gender, birth }` → 로그인 응답. 만 19세 미만 거절 |
| POST | `/api/app/auth/password/reset` | 비밀번호 찾기 — 휴대폰 인증 뒤 새 비밀번호 | `{ loginId, phoneToken, newPassword }` (8~20자 · 영문 + 숫자) · 아이디 계정만 |
| PUT | `/api/app/me/password` | 비밀번호 변경 | `{ current, next }` — 지금 비밀번호 틀리면 1004 · 같은 비밀번호 거절 |
| POST | `/api/app/auth/logout` | 로그아웃 · 푸시 토큰 해제 | — |
| DELETE | `/api/app/me` | 탈퇴 (앱 안) | `{ reason? }` · 재가입 제한 【30일】 |

### 3-2 내 프로필 (A-02b · A-10)
| 메서드 | 주소 | 하는 일 |
|---|---|---|
| GET | `/api/app/me` | 내 정보 + `profileCheck { ready, required[], missing[], percent }` + `review { inReview, reviewUntil, count, score? }` |
| PATCH | `/api/app/me/profile` | 자기소개 · 관심사 · 원하는 만남 · MBTI · 음주 · 흡연 · 종교 · 질문 답변 등 (금지어 검사 · 자기소개 20자 이상). **처음 필수(사진 3 · 소개)가 채워지면 첫인상 평가 48시간 시작** |
| POST | `/api/app/me/photos` | 사진 올리기 (multipart · 최대 6장 · 형식 · 용량 검사) → `Photo` |
| DELETE | `/api/app/me/photos/{id}` | 사진 지우기 (3장 미만이 되면 매칭 잠금 안내) |
| PUT | `/api/app/me/photos/order` | 순서 바꾸기 `{ ids: [] }` |
| PUT | `/api/app/me/notify` | 알림 설정 `{ message, match, preview }` |
| POST | `/api/app/me/push-token` | 푸시 토큰 등록 `{ token, platform }` |

### 3-3 첫인상 평가 (A-02c)
| 메서드 | 주소 | 하는 일 |
|---|---|---|
| GET | `/api/app/ratings/todo` | 내가 평가할 새 이성 목록 (평가 기간 중 · 아직 안 한 사람) |
| POST | `/api/app/ratings` | `{ target, score: 1..5 }` — 한 사람에 한 번 · 상대에게 보이지 않음 |
| (배치) | — | 평가 기간이 끝나면 평균 → `member.score` · 최소 평가 수 미만이면 연장 |

### 3-4 탐색 · 좋아요 (A-04 · A-05 · A-09 · A-11)
| 메서드 | 주소 | 하는 일 |
|---|---|---|
| GET | `/api/app/explore/nearby` | 후보 카드 — 거리 · 성별 · 나이 조건 + **점수 차 1 → 1.5 → 전체** 순 · 같은 구간은 공통 관심사 · 거리순. 제외: 차단 · 신고 · 대화 중 · 요청 보낸 · 정지 · 평가 중 · 미완성. 내가 미완성 · 평가 중이면 2001 · 2002 |
| POST | `/api/app/explore/pass` | 넘기기 `{ target }` |
| POST | `/api/app/explore/random` | 랜덤 1회 차감 → 비슷한 점수의 이성 1명 (`Member`) · 없으면 `null` (차감 안 함) · 다 썼으면 2003 |
| POST | `/api/app/likes` | 좋아요 요청 `{ target, via: 'NEARBY'|'RANDOM' }` → `{ status: 'SENT' }` 또는 상대가 이미 보냈으면 `{ status: 'MATCHED', room }`. NEARBY 는 하트 1 차감(무료 먼저) · RANDOM 은 찾을 때 이미 차감 |
| GET | `/api/app/likes/incoming` · `/outgoing` | 받은 좋아요(대기) · 보낸 좋아요(대기) |
| POST | `/api/app/likes/{id}/accept` | OK → 대화방 생성 (`type = via`) → `{ room }` · 상대에게 알림 |
| POST | `/api/app/likes/{id}/decline` | 거절 (상대에게 알리지 않음) |
| DELETE | `/api/app/likes/{id}` | 보낸 좋아요 취소 (보낸 사람 · PENDING 일 때만) → `CANCELED` · 상대 받은 목록에서 사라짐 · **하트 · 무료 사용량은 돌려주지 않음** · 이미 처리됐으면 400 |
| GET | `/api/app/members/{id}` | 상대 프로필 (공통 관심사 포함 · 점수 · 정확 위치 없음) |

### 3-5 사용량 · 충전 (A-12)
| 메서드 | 주소 | 하는 일 |
|---|---|---|
| GET | `/api/app/quota` | `Quota` — 매일 자정 무료분 다시 채움 |
| GET | `/api/app/shop/packs` | 판매 중인 상품 (`active=true`) — 관리자 요금 설정 값 |
| POST | `/api/app/shop/purchase` | `{ packId, platform, receipt }` → **서버가 스토어 영수증 검증** 후 지갑에 더함 → `Quota` (프로토타입은 결제 예시) |

### 3-6 대화 (A-06 · A-07 · A-08)
| 메서드 | 주소 | 하는 일 |
|---|---|---|
| GET | `/api/app/rooms` | 내 대화방 목록 (안 읽은 수 · 마지막 메시지 · 근처 / 랜덤) |
| GET | `/api/app/rooms/{id}/messages?before=` | 지난 메시지 (위로 더 보기) |
| POST | `/api/app/rooms/{id}/messages` | 보내기 `{ kind, text? , mediaId? }` — **서버가 금지어 다시 검사**: 막기면 3001 · 가리기면 가린 글로 저장 · 막힌 기록 남김 |
| POST | `/api/app/rooms/{id}/media` | 사진 · 동영상 올리기 (사진 【10MB】 · 동영상 【60초 · 100MB】) → `mediaId` |
| POST | `/api/app/rooms/{id}/read` | 읽음 처리 |
| POST | `/api/app/rooms/{id}/leave` | 나가기 (상대에게 시스템 메시지 · 다시 못 들어감) |
| GET · POST | `/api/app/blocks` · DELETE `/api/app/blocks/{target}` | 차단 목록 · 차단(열린 방은 나가기) · 풀기 |
| POST | `/api/app/reports` | 신고 `{ target, reason, detail, roomId?, attach }` — attach(신고자 동의)면 최근 메시지 20개를 근거로 첨부 · 자동 차단 · 접수만으로는 정지하지 않음 (자동 영구 정지는 아래 `handle`) |

**실시간 (`/ws`, STOMP)** — 구독 `/user/queue/messages` (새 메시지 · 읽음) · `/user/queue/notify` (새 알림 수 · 좋아요 · OK). 앱이 꺼져 있으면 같은 내용을 푸시(FCM)로.

### 3-7 알림 · 고객센터 (A-03 🔔 · A-13 · A-14 · A-15)
| 메서드 | 주소 | 하는 일 |
|---|---|---|
| GET | `/api/app/notifications` | 알림 목록 — 해야 할 일(프로필 미완성 · 하트 소진) 고정 + 받은 좋아요 · OK · 새 메시지 · 상담 답변 · 공지 · 점수 결과 · `unseen` 수 |
| POST | `/api/app/notifications/seen` | 다 봤음 (이 시각 이후만 새 알림) |
| GET | `/api/app/notices` · `/notices/{id}` | 공지사항 (고정 먼저) · 열면 읽음 |
| GET | `/api/app/faqs` | 자주 묻는 질문 |
| GET | `/api/app/inquiries` | 내 1:1 문의 |
| POST | `/api/app/inquiries` | 문의 남기기 `{ category, title, body }` (제목 2자 · 내용 10자 이상) → 답변 오면 알림 |

### 3-8 설정값 (앱이 처음에 받음)
| 메서드 | 주소 | 하는 일 |
|---|---|---|
| GET | `/api/app/events` | 홈 배너 — 노출 켜짐 + 기간 안 · 순서대로 |
| GET | `/api/app/config` | 관심사 목록 · 무료 개수 · 금지어 규칙 · 더한 규칙 `filterCustom`(입력 칸 미리 안내용 — 최종 검사는 서버) · 최소 앱 버전 |

## 4. 관리자 API

| 메서드 | 주소 | 하는 일 (화면) |
|---|---|---|
| POST · GET | `/api/admin/auth/login` · `/logout` · `/me` | 관리자 로그인 (W-01) — 비밀번호 해시 · 5번 틀리면 10분 잠금 · 세션 id 바꿈 · 접속 기록 · 2단계 인증 【본 개발】. 역할 ADMIN(전체) · STAFF(보기 + 신고 처리 + 문의 답변) |
| GET | `/api/admin/dashboard` | 오늘 숫자 · 14일 차트 · 먼저 볼 신고 · 오늘 처리할 일 `todo[{ key, level: 'urgent'|'todo'|'info', count, title, sub, to }]` (W-02) — todo 는 프로토타입 화면에서 계산, 서버 코드는 【본 개발】 |
| GET | `/api/admin/members?q=&status=` | 회원 목록 — 앱 가입 회원 포함 · 가입일 최신순 (W-03) |
| GET | `/api/admin/members/{id}` | 회원 상세 — 프로필 · 첫인상 점수 · 신고 이력 · 제재 이력 · 마지막 접속 (W-03b) |
| POST | `/api/admin/members/{id}/status` | 정지 · 영구 정지 · 해제 `{ status, reason }` (사유 필수 · 기록) |
| GET | `/api/admin/matches` · POST `/matches/{id}/close` | 매칭 목록 · 대화방 닫기 — **대화 내용은 내려 주지 않음** (W-04) |
| GET | `/api/admin/reports?status=` · `/reports/{id}` | 신고 목록 · 상세(근거 대화 — 열람 기록 남김) (W-05 · W-05b) |
| POST | `/api/admin/reports/{id}/ops-notice` | 운영팀 안내 `{ to: 'TARGET'|'REPORTER'|'BOTH', text(200자) }` → 받는 사람에게 알림(KIND `OPS`) · BOTH 이고 대화방이 있으면 대화방에 SYSTEM 메시지(보낸 사람 `ops`) · 조치 기록 `REPORT_OPS_NOTICE` · 직원(STAFF)도 가능 |
| POST | `/api/admin/reports/{id}/handle` | 처리 `{ action: 'NONE'|'WARNING'|'SUSPEND_7'|'SUSPEND_30'|'BAN', memo }` → 대상 상태 변경 · 신고자 결과 알림 · 위반 처리(NONE 아님) 뒤 그 회원의 **위반 확인(RESOLVED) 신고가 운영 설정 `report.autoBan`(기본 3 · 0 = 끔)건 이상이면 자동 영구 정지** (같은 신고자는 1건 · 로그인 끊기 · 대화방 닫기 · 제재 처리자 `SYSTEM` → 화면 「자동」 · 남은 미처리 신고는 그대로) |
| GET · POST · PUT · DELETE | `/api/admin/events(/{id})` · PUT `/events/{id}/shown` | 이벤트 관리 (W-09) — 만들기 · 수정 · 삭제(IS_ACTIVE=0) · 노출 켜기/끄기 · 기간 · 이동 화면 · 배너 이미지 |
| PUT | `/api/admin/events/order` | 순서 바꾸기 `{ ids: [] }` |
| GET · PUT | `/api/admin/pricing` | 요금 설정 (W-08) — `{ free: { likes, random }, packs: Pack[] }` 저장하면 앱에 바로 반영 |
| GET | `/api/admin/purchases` | 충전 기록 |
| GET · PUT | `/api/admin/filter` | 금지어 설정 (W-07) — `{ rules: Rule[], words, action: 'BLOCK'|'MASK' }` · `Rule { id, label, kind?: 'WORDS'|'PATTERN', values?, pattern?, on }` — kind 없으면 기본 규칙(phone · account · email · url · messenger). 보낸 목록 순서대로 저장, **목록에 없는 규칙은 지움**(`IS_ACTIVE=0` · 기본 규칙은 다시 보내면 되살아남) · 빈 글 · 인사에 걸리는 패턴은 400 |
| POST | `/api/admin/filter/test` | 문장 시험 `{ text }` → `{ hits, masked }` |
| GET | `/api/admin/filter/logs` | 막힌 기록 |
| GET · PUT | `/api/admin/settings` | 운영 설정 (W-06) — 반경 · 관심사 · 평가 기간 · 점수 차 단계 · 자동 영구 정지 기준 `autoBanReports`(위반 확인 신고 건수 · 0 = 끔) |
| GET · POST · PUT · DELETE | `/api/admin/notices(/{id})` | 공지사항 작성 · 수정 · 삭제 · 고정 (W-10) |
| GET · POST | `/api/admin/inquiries` · `/inquiries/{id}/answer` | 1:1 문의 목록(답변 대기 · 완료) · 답변 · 답변 고치기 `{ answer }` → 앱 알림 (W-11) |
| GET | `/api/admin/audit` | 관리자 조치 · 열람 기록 (로그인 · 회원 열람 · 상태 변경 · 신고 열람/처리 · 설정 저장 …) 【화면 예정】 |
| GET | `/api/files/{key}?exp=&sig=` | 사진 · 동영상 — 10분짜리 서명 주소만 (본 개발은 CDN 서명 주소) |

## 5. 프로토타입 → 서버로 바꿀 때
| 지금 (예시) | 서버 붙이면 |
|---|---|
| 앱 · 관리자가 같은 브라우저 저장소(`meeting-app-v1` · `meeting-pricing-v1` · `meeting-filter-v1` · `meeting-events-v1` · 정지 상태 `meeting-sanctions-v1`)를 같이 읽음 | 위 API · WebSocket 으로 |
| 예시 상대가 몇 초 뒤 자동 OK · 자동 답장 | 실제 상대 |
| 공지 · 문의 답변을 브라우저 저장소(`meeting-notices-v1` · `meeting-answers-v1`)로 앱과 공유 | 서버 API |
| 알림을 앱이 데이터에서 계산 | 서버가 알림을 만들어 저장 · 푸시 |
| 금지어를 앱에서만 검사 | 앱은 미리 안내, **서버가 최종 검사** |
| 아이디 가입 · 바꾼 비밀번호를 기기에 그대로 저장 · 비밀번호 찾기 휴대폰 인증은 예시 · 임시 계정 | 서버 해시 저장 · 임시 계정 삭제 |
| 화면명세서용 `?spec=화면&as=계정` 바로 열기 · 명세서가 관리자 자동 로그인 | 본 개발 빌드에서 뺀다 |
| 결제 예시 | 스토어 인앱결제 + 서버 영수증 검증 |

## 6. 서버 코드 (`backend/` · 미연동)

> 2026-12-24 — 위 API 를 코드로 만들어 두었다. **앱 · 관리자 웹과 연결하지 않았다** (둘 다 아직 브라우저 저장소로 돈다). `backend/.db.env` 가 없으면 `run_docker.sh dev` 도 백엔드를 띄우지 않는다.

| 항목 | 내용 |
|---|---|
| 스택 | Spring Boot 4 · Java 21 · Gradle · jOOQ 3.20 · Flyway 12 · MariaDB · Lombok · WebSocket(STOMP) |
| 패키지 | `com.meeting` — `config/` · `controller/{app,admin}` · `service/{rule,infra,admin}` · `repository/` · `dto/{request,response,internal}` · `utils/` |
| 모듈 | `jooq-module` (JQ 접두사 생성 규칙) · `db-migration` (Flyway Java 마이그레이션 자리 · `SecretBox` AES-GCM · `PasswordHasher` PBKDF2) |
| DB | `V1` 회원 · 로그인 수단 · 사진 · 토큰 · 휴대폰 인증 · 푸시 / `V2` 평가 · 좋아요 · 넘기기 · 대화방 · 메시지 · 차단 / `V3` 지갑 · 상품 · 충전 기록 / `V4` 신고 · 제재 · 금지어 / `V5` 공지 · FAQ · 문의 · 배너 · 알림 / `V6` 관리자 · 조치 기록 · 운영 설정 / `V7` 기초 데이터 / `V8` 더한 금지어 규칙(KIND · VALUE_TEXT · IS_ACTIVE) · 좋아요 CANCELED · 자동 정지 기준 |
| 빌드 | DB 가 있으면(`DB_HOST` 또는 `-Pdb`) flywayMigrate → generateJooq → compileJava. 없으면 저장소의 `src/main/generated` 로 바로 컴파일 (CI `./gradlew test` 는 DB 없이 돈다). 스키마를 바꾸면 DB 를 띄우고 다시 생성해 함께 커밋 |
| 테스트 | DB 없는 순수 계산 28개 — 금지어(앱과 같은 결과) · 매칭 순서 · 프로필 점검 · 사용량 · 접근 규칙 · 암호화 |
| 저장 원칙 | 비밀번호 PBKDF2 해시 · 토큰 / 휴대폰 번호 / 영수증은 SHA-256 · 메시지 본문 AES-GCM 암호문 · 금지어 기록은 원문 없이 · 삭제는 `IS_ACTIVE=0` |
| 응답 이름 | 내 정보의 알림 설정은 `alerts { message, match, preview }` (Java 예약 이름 때문에 `notify` 대신) |
| 계정 | dev(`app.demo-seed=true`)만 `demo-seed/accounts.json` 임시 계정(admin · user1 · user2) · 운영 첫 관리자는 `ADMIN_INIT_ID` · `ADMIN_INIT_PASSWORD` (관리자가 없을 때 한 번) |
| 비밀값 | `backend/.db.env` (git 제외) — DB_HOST · DB_PORT · DB_NAME · DB_USER · DB_PASSWORD · APP_ENC_KEY(base64 32바이트 · 없으면 서버가 안 뜸) |

### 아직 자리만 있는 것 (본 개발에서 붙임)
| 자리 | 지금 | 본 개발 |
|---|---|---|
| `SmsSender` | dev 는 서버 기록에 인증번호, 운영은 미연동 | 본인확인 서비스 · 문자 업체 |
| `SocialVerifier` | dev 는 `code = "dev:사용자번호"` 만 통과 | 카카오 · 네이버 · 구글 토큰 API · 애플 identity token 검증 |
| `ReceiptVerifier` | dev 는 `DEV-` 로 시작하는 영수증만 통과 | Google Play · App Store 서버 검증 + 환불 알림 |
| `PushSender` | 기록만 | FCM HTTP v1 |
| `FileStore` | 서버 디스크 + 서명 주소 | 오브젝트 스토리지 + CDN |
| 실시간 브로커 | 서버 한 대용 내장 브로커 | Redis (여러 대 · 근처 검색 캐시) |
| 관리자 2단계 인증 | 없음 | OTP |
| 대시보드 「오늘 처리할 일」 | 관리자 화면이 브라우저 저장소로 계산 | `/api/admin/dashboard` 의 todo (신고 · 문의 · 금지어 기록 · 배너 · 제재 집계) |
