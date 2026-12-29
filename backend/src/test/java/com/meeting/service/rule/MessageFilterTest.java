package com.meeting.service.rule;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

import java.util.List;
import java.util.Set;

import org.junit.jupiter.api.Test;

/** 금지어 검사 — shared/filter 와 같은 결과인지 (앱 검사와 서버 검사가 달라지면 안 됨) */
class MessageFilterTest {

    private static final MessageFilter.Settings ALL = new MessageFilter.Settings(
            Set.of("phone", "account", "email", "url", "messenger"), List.of("계좌", "송금", "투자 수익", "선입금"), "BLOCK");

    @Test
    void 평범한_문장은_통과() {
        assertFalse(MessageFilter.check("주말에 한강에서 러닝 어때요?", ALL).hit());
    }

    @Test
    void 전화번호는_띄어쓰기_하이픈_한글로_써도_찾는다() {
        assertEquals(List.of("전화번호"), MessageFilter.check("010-1234-5678 로 연락 주세요", ALL).hits());
        assertEquals(List.of("전화번호"), MessageFilter.check("공일공 일이삼사 오육칠팔", ALL).hits());
        assertEquals(List.of("전화번호"), MessageFilter.check("0 1 0 1 2 3 4 5 6 7 8", ALL).hits());
    }

    @Test
    void 앞자리를_빼거나_지역번호여도_전화번호() {
        assertEquals(List.of("전화번호"), MessageFilter.check("1234-5678 로 문자 줘", ALL).hits());
        assertEquals(List.of("전화번호"), MessageFilter.check("1234 5678", ALL).hits());
        assertEquals(List.of("전화번호"), MessageFilter.check("12345678", ALL).hits());
        assertEquals(List.of("전화번호"), MessageFilter.check("123-4567", ALL).hits());
        assertEquals(List.of("전화번호"), MessageFilter.check("02-123-4567", ALL).hits());
        assertEquals(List.of("전화번호"), MessageFilter.check("일이삼사 오육칠팔", ALL).hits());
        assertEquals(List.of("전화번호"), MessageFilter.check("010 일이삼사 5678", ALL).hits());
    }

    @Test
    void 가격_날짜_개수는_전화번호가_아니다() {
        assertFalse(MessageFilter.check("1,000,000원 들었어요", ALL).hit());
        assertFalse(MessageFilter.check("2026.12.24 에 만나요", ALL).hit());
        assertFalse(MessageFilter.check("구독자 1234567명", ALL).hit());
        assertFalse(MessageFilter.check("₩12,000,000", ALL).hit());
    }

    @Test
    void 계좌번호는_전화번호가_아닌_긴_숫자() {
        assertTrue(MessageFilter.check("110-123-456789 로 보내", ALL).hits().contains("계좌번호"));
    }

    @Test
    void 이메일_링크_메신저() {
        assertTrue(MessageFilter.check("abc@mail.com", ALL).hits().contains("이메일"));
        assertFalse(MessageFilter.check("abc@mail.com", ALL).hits().contains("링크"));
        assertTrue(MessageFilter.check("www.example.kr 들어와", ALL).hits().contains("링크"));
        assertTrue(MessageFilter.check("카 톡 아이디 알려줘", ALL).hits().contains("외부 메신저"));
    }

    @Test
    void 관리자_금지어는_띄어쓰기_무시() {
        assertTrue(MessageFilter.check("투자수익 보장해요", ALL).hits().contains("금지어 「투자 수익」"));
    }

    @Test
    void 가리기는_찾은_부분만_별표() {
        MessageFilter.Result r = MessageFilter.check("내 번호 010 1234 5678 이야", ALL);
        assertEquals("내 번호 ***야", r.masked()); // 앱(shared/filter)과 같은 결과 — 한글 숫자 「이」 까지 가린다
        assertEquals("*** 주세요", MessageFilter.check("카톡 주세요", ALL).masked());
    }

    @Test
    void 꺼진_규칙은_검사하지_않는다() {
        MessageFilter.Settings off = new MessageFilter.Settings(Set.of(), List.of(), "MASK");
        assertFalse(MessageFilter.check("010-1234-5678", off).hit());
    }

    @Test
    void 관리자가_더한_규칙() {
        MessageFilter.Settings s = new MessageFilter.Settings(java.util.Set.of(), List.of(), "MASK", List.of(
                new MessageFilter.CustomRule("선입금 요구", "WORDS", List.of("선입금", "입금 먼저"), null),
                new MessageFilter.CustomRule("코인", "PATTERN", List.of(), "코인\\s*(방|리딩)")));
        assertEquals(List.of("선입금 요구"), MessageFilter.check("입 금 먼저 해 주시면 돼요", s).hits());
        assertEquals(List.of("코인"), MessageFilter.check("코인 리딩방 들어와요", s).hits());
        assertEquals("*** 들어와요", MessageFilter.check("코인 리딩 들어와요", s).masked());
        assertFalse(MessageFilter.check("주말에 영화 볼래요?", s).hit());
    }

    @Test
    void 위험한_패턴은_못_더한다() {
        assertEquals("빈 글에도 걸리는 패턴이에요 — 모든 메시지가 막혀요", MessageFilter.patternProblem(".*"));
        assertEquals("평범한 인사에도 걸리는 패턴이에요", MessageFilter.patternProblem("요"));
        assertEquals("정규식 형식이 맞지 않아요", MessageFilter.patternProblem("(abc"));
        assertEquals(null, MessageFilter.patternProblem("코인\\s*방"));
    }
}
