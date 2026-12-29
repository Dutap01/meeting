package com.meeting.dto.internal;

import java.time.LocalDate;

/** 가입할 때 MEMBERS 에 넣는 값 */
public record NewMember(String id, String nickname, String gender, LocalDate birth, String phoneHash, boolean phoneVerified) {
}
