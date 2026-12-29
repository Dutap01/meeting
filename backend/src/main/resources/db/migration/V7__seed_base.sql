-- 기초 데이터 — 운영 설정 · 금지어 · 충전 상품 · 공지 · 자주 묻는 질문 · 이벤트 배너 (shared/* 기본값과 같게)
-- 계정은 넣지 않는다: dev 는 DemoSeedService(demo-seed/accounts.json) · 운영 첫 관리자는 AdminBootstrap(환경변수)

INSERT INTO APP_SETTINGS (SETTING_KEY, SETTING_VALUE) VALUES
 ('match.maxDistanceKm', '10'),
 ('match.autoExpandKm', '50'),
 ('match.ageMin', '19'),
 ('match.scoreGapSteps', '1,1.5,5'),
 ('review.hours', '48'),
 ('review.minCount', '10'),
 ('free.likes', '5'),
 ('free.random', '3'),
 ('filter.action', 'BLOCK'),
 ('app.minVersion', '1.0.0');

INSERT INTO FILTER_RULES (RULE_ID, LABEL, DESCRIPTION, IS_ON, SORT_ORDER) VALUES
 ('phone', '전화번호', '010-1234-5678 · 010 1234 5678 · 공일공… 처럼 띄우거나 한글로 써도 찾아요', 1, 1),
 ('account', '계좌번호', '숫자 10~14자리 (띄어쓰기 · 하이픈 무시)', 1, 2),
 ('email', '이메일', 'abc@mail.com', 1, 3),
 ('url', '링크', 'http · www · .com · .kr · 오픈채팅 주소', 1, 4),
 ('messenger', '외부 메신저 아이디', '카톡 · 오픈채팅 · 텔레그램 · 인스타 · 라인 · DM', 1, 5);

INSERT INTO FILTER_WORDS (FILTER_WORDS_ID, WORD) VALUES
 ('fw-0001', '계좌'), ('fw-0002', '송금'), ('fw-0003', '투자 수익'), ('fw-0004', '선입금');

INSERT INTO PACKS (PACKS_ID, KIND, AMOUNT, PRICE, TAG, SORT_ORDER) VALUES
 ('H5', 'hearts', 5, 2500, NULL, 1),
 ('H10', 'hearts', 10, 4500, '인기', 2),
 ('H30', 'hearts', 30, 11900, '12% 할인', 3),
 ('H50', 'hearts', 50, 17900, '28% 할인', 4),
 ('R3', 'random', 3, 1900, NULL, 5),
 ('R10', 'random', 10, 4900, '인기', 6),
 ('R30', 'random', 30, 12900, '32% 할인', 7);

INSERT INTO NOTICES (NOTICES_ID, TAG, TITLE, BODY, IS_PINNED) VALUES
 ('nt-001', '점검', '서버 점검 안내 (예시)', '점검 시간에는 대화 · 탐색을 이용할 수 없어요. 이용에 불편을 드려 죄송해요.', 0),
 ('nt-002', '업데이트', '첫인상 평가가 생겼어요', '가입 후 48시간 동안 이성 회원들이 사진을 보고 1~5점으로 평가해요.\n평균 점수가 비슷한 분들을 먼저 소개해 드려요. 준 점수와 받은 점수는 상대에게 보이지 않아요.', 0),
 ('nt-004', '공지', '안전한 만남을 위한 이용 수칙', '첫 만남은 사람이 많은 공개된 장소에서 해 주세요.\n연락처 · 계좌 · 메신저 아이디는 대화에서 자동으로 가려져요.\n불편한 상대는 대화방 ⋯ 메뉴에서 바로 신고 · 차단할 수 있어요.', 1);

INSERT INTO FAQS (FAQS_ID, QUESTION, ANSWER, SORT_ORDER) VALUES
 ('fq-1', '하트를 눌렀는데 왜 바로 대화가 안 되나요?', '하트는 좋아요 요청이에요. 상대가 OK를 눌러야 대화방이 열려요. 보낸 좋아요는 「좋아요 › 보낸」에서 볼 수 있어요.', 1),
 ('fq-2', '매칭이 안 돼요.', '사진 3장 이상 · 자기소개 20자 이상을 채워야 매칭돼요. 가입 후 48시간은 첫인상 평가 기간이라 탐색이 잠겨 있어요.', 2),
 ('fq-3', '무료 하트 · 랜덤은 언제 다시 생기나요?', '매일 자정에 다시 채워져요. 더 쓰고 싶으면 「충전」에서 개수로 살 수 있어요 (구독 아님).', 3),
 ('fq-4', '전화번호를 보냈는데 가려졌어요.', '안전을 위해 연락처 · 계좌 · 메신저 아이디는 대화에서 막히거나 가려져요. 충분히 대화한 뒤 직접 만나 교환해 주세요.', 4),
 ('fq-5', '내 첫인상 점수는 누가 볼 수 있나요?', '나만 볼 수 있어요. 다른 회원에게는 보이지 않고, 비슷한 점수끼리 소개하는 데만 써요.', 5);

INSERT INTO EVENT_BANNERS (EVENT_BANNERS_ID, TITLE, SUB, EMOJI, COLOR_FROM, COLOR_TO, LINK, SORT_ORDER) VALUES
 ('ev-2', '첫인상 평가 오픈', '새로 온 이성 평가하고 나와 맞는 사람 찾기', '⭐', '#A18CD1', '#FBC2EB', 'Rate', 1),
 ('ev-3', '안전한 만남 수칙', '첫 만남은 공개된 장소에서 · 연락처는 천천히', '🛡️', '#43C6AC', '#8FD3F4', 'Notice', 2);
