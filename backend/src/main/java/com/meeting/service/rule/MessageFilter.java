package com.meeting.service.rule;

import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/**
 * 금지어 · 연락처 거르기 — shared/filter 의 checkMessage 와 같은 규칙 (앱은 미리 안내, 서버가 최종 검사).
 * 띄어쓰기 · 하이픈 · 점을 지우고 소문자로 바꾼 뒤, 한글 숫자(공일공…)가 7자 이상 이어지면 숫자로 읽는다.
 * DB 없이 도는 순수 계산 — MessageFilterTest.
 */
public final class MessageFilter {

    /** 관리자 설정 — 켜진 기본 규칙 id · 금지어 · BLOCK(보내지 않음) / MASK(가려서 보냄) · 켜진 더한 규칙 */
    public record Settings(Set<String> onRules, List<String> words, String action, List<CustomRule> custom) {
        public Settings(Set<String> onRules, List<String> words, String action) {
            this(onRules, words, action, List.of());
        }
    }

    /** 관리자가 더한 규칙 — WORDS(단어 묶음 · 띄어쓰기 무시) · PATTERN(정규식 · 대소문자 무시). 걸리면 label 이 hits 에 */
    public record CustomRule(String label, String kind, List<String> values, String pattern) {
    }

    /** 더할 패턴 검사 — 문제가 있으면 안내 문구, 없으면 null (shared/filter validateCustomRule 과 같은 규칙) */
    public static String patternProblem(String pattern) {
        try {
            Pattern p = Pattern.compile(pattern, Pattern.CASE_INSENSITIVE | Pattern.UNICODE_CASE);
            if (p.matcher("").find()) {
                return "빈 글에도 걸리는 패턴이에요 — 모든 메시지가 막혀요";
            }
            if (p.matcher("안녕하세요 반가워요").find()) {
                return "평범한 인사에도 걸리는 패턴이에요";
            }
            return null;
        } catch (java.util.regex.PatternSyntaxException e) {
            return "정규식 형식이 맞지 않아요";
        }
    }

    /** hits 가 비면 통과. MASK 일 때 보낼 글은 masked */
    public record Result(List<String> hits, String masked) {
        public boolean hit() {
            return !hits.isEmpty();
        }
    }

    static final List<String> MESSENGER = List.of("카톡", "카카오톡", "kakao", "katalk", "오픈채팅", "오픈톡", "텔레그램", "telegram", "텔레",
            "인스타", "insta", "라인아이디", "lineid", "디엠", "dm주세요", "아이디알려");
    private static final Map<Character, Character> KOR_DIGIT = Map.ofEntries(
            Map.entry('공', '0'), Map.entry('영', '0'), Map.entry('일', '1'), Map.entry('이', '2'), Map.entry('삼', '3'), Map.entry('사', '4'),
            Map.entry('오', '5'), Map.entry('육', '6'), Map.entry('칠', '7'), Map.entry('팔', '8'), Map.entry('구', '9'));

    private static final Pattern SEP = Pattern.compile("[\\s\\-._·,/|()\\[\\]]+");
    private static final Pattern KOR_RUN = Pattern.compile("[0-9공영일이삼사오육칠팔구]{7,}");
    private static final Pattern PHONE = Pattern.compile("01[016789]\\d{7,8}");
    private static final Pattern LANDLINE = Pattern.compile("0(2|[3-6][1-5])\\d{7,8}");
    private static final Pattern DIGITS = Pattern.compile("\\d+");
    private static final Pattern UNIT_AFTER = Pattern.compile("^(원|만|천|억|년|월|일|개|명|살|세|시|분|초|km|cm|kg|%)");
    private static final Pattern DATE8 = Pattern.compile("^(19|20)\\d{2}(0[1-9]|1[0-2])(0[1-9]|[12]\\d|3[01])$");
    private static final Pattern ACCOUNT = Pattern.compile("\\d{10,14}");
    private static final Pattern EMAIL = Pattern.compile("[\\w.+-]+@[\\w-]+\\.[a-z.]{2,}", Pattern.CASE_INSENSITIVE);
    private static final Pattern URL = Pattern.compile("(https?://|www\\.|\\.(com|kr|net|io|me)\\b|open\\.kakao)", Pattern.CASE_INSENSITIVE);
    private static final Pattern MASK_DIGITS = Pattern.compile("(?:[\\d공영일이삼사오육칠팔구][\\s\\-.]*){7,}");
    private static final Pattern MASK_URL = Pattern.compile("(https?://\\S+|www\\.\\S+|\\S+\\.(com|kr|net|io|me)\\S*)", Pattern.CASE_INSENSITIVE);

    private MessageFilter() {
    }

    static String normalize(String text) {
        String n = SEP.matcher(text.toLowerCase()).replaceAll("");
        Matcher m = KOR_RUN.matcher(n);
        StringBuilder sb = new StringBuilder();
        while (m.find()) {
            StringBuilder d = new StringBuilder();
            for (char c : m.group().toCharArray()) {
                d.append(KOR_DIGIT.getOrDefault(c, c));
            }
            m.appendReplacement(sb, d.toString());
        }
        m.appendTail(sb);
        return sb.toString();
    }

    /**
     * 전화번호 찾기 (normalize 한 글에서) — shared/filter hasPhone 과 같은 규칙
     *   휴대폰 01X · 지역번호 02 / 0XX + 7~8자리, 또는 앞자리를 뺀 7~8자리 숫자 (단위가 붙거나 날짜 모양이면 뺌)
     */
    static boolean hasPhone(String n) {
        if (PHONE.matcher(n).find() || LANDLINE.matcher(n).find()) {
            return true;
        }
        Matcher m = DIGITS.matcher(n);
        while (m.find()) {
            String d = m.group();
            if (d.length() < 7 || d.length() > 8) {
                continue;
            }
            if (m.start() > 0 && (n.charAt(m.start() - 1) == '₩' || n.charAt(m.start() - 1) == '$')) {
                continue;
            }
            if (UNIT_AFTER.matcher(n.substring(m.end())).find()) {
                continue;
            }
            if (d.length() == 8 && DATE8.matcher(d).matches()) {
                continue;
            }
            return true;
        }
        return false;
    }

    public static Result check(String text, Settings s) {
        String n = normalize(text);
        Set<String> on = s.onRules();
        List<String> hits = new ArrayList<>();
        boolean phone = hasPhone(n);
        if (on.contains("phone") && phone) {
            hits.add("전화번호");
        }
        if (on.contains("account") && !phone && ACCOUNT.matcher(n).find()) {
            hits.add("계좌번호");
        }
        if (on.contains("email") && EMAIL.matcher(text).find()) {
            hits.add("이메일");
        }
        if (on.contains("url") && URL.matcher(EMAIL.matcher(text).replaceAll("")).find()) {
            hits.add("링크");
        }
        if (on.contains("messenger") && MESSENGER.stream().anyMatch(n::contains)) {
            hits.add("외부 메신저");
        }
        for (String w : s.words()) {
            if (!w.isBlank() && n.contains(normalize(w))) {
                hits.add("금지어 「" + w + "」");
            }
        }

        List<String> customWords = new ArrayList<>();
        List<Pattern> customPatterns = new ArrayList<>();
        for (CustomRule r : s.custom()) {
            if ("WORDS".equals(r.kind())) {
                List<String> vs = r.values() == null ? List.of() : r.values().stream().filter(w -> !w.isBlank()).toList();
                if (vs.stream().anyMatch(w -> n.contains(normalize(w)))) {
                    hits.add(r.label());
                }
                customWords.addAll(vs);
            } else if ("PATTERN".equals(r.kind()) && r.pattern() != null && patternProblem(r.pattern()) == null) {
                Pattern p = Pattern.compile(r.pattern(), Pattern.CASE_INSENSITIVE | Pattern.UNICODE_CASE);
                if (p.matcher(text).find()) {
                    hits.add(r.label());
                }
                customPatterns.add(p);
            }
        }

        String masked = text;
        if (!hits.isEmpty()) {
            for (Pattern p : customPatterns) {
                masked = p.matcher(masked).replaceAll("***");
            }
            masked = MASK_DIGITS.matcher(masked).replaceAll("***");
            masked = EMAIL.matcher(masked).replaceAll("***");
            masked = MASK_URL.matcher(masked).replaceAll("***");
            List<String> all = new ArrayList<>(MESSENGER);
            all.addAll(s.words());
            all.addAll(customWords);
            for (String w : all) {
                if (w.isBlank()) {
                    continue;
                }
                String compact = w.replaceAll("\\s+", "");
                StringBuilder re = new StringBuilder();
                for (int i = 0; i < compact.length(); i++) {
                    if (i > 0) {
                        re.append("\\s*");
                    }
                    re.append(Pattern.quote(String.valueOf(compact.charAt(i))));
                }
                masked = Pattern.compile(re.toString(), Pattern.CASE_INSENSITIVE | Pattern.UNICODE_CASE).matcher(masked).replaceAll("***");
            }
        }
        return new Result(List.copyOf(hits), masked);
    }
}
