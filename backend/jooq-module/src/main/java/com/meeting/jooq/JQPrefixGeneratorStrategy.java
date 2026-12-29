package com.meeting.jooq;

import org.jooq.codegen.DefaultGeneratorStrategy;
import org.jooq.meta.Definition;

/** jOOQ 생성 규칙 — 테이블 클래스에 JQ 접두사 (JQMembers.MEMBERS). 레코드 · POJO 이름은 그대로 */
public class JQPrefixGeneratorStrategy extends DefaultGeneratorStrategy {

    @Override
    public String getJavaClassName(final Definition definition, final Mode mode) {
        if (mode == Mode.DEFAULT) {
            return "JQ" + super.getJavaClassName(definition, mode);
        }
        return super.getJavaClassName(definition, mode);
    }
}
