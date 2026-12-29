package com.meeting.service.admin;

import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;

import com.meeting.dto.internal.AdminCtx;
import com.meeting.dto.response.admin.match.AdminRoomDto;
import com.meeting.jooq.tables.records.MembersRecord;
import com.meeting.jooq.tables.records.RoomsRecord;
import com.meeting.repository.AdminRepository;
import com.meeting.repository.MemberRepository;
import com.meeting.repository.RoomRepository;
import com.meeting.utils.ApiError;
import com.meeting.utils.Audit;
import com.meeting.utils.DomainException;
import com.meeting.utils.PageResult;
import com.meeting.utils.Times;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

/** 매칭 관리 (W-04) — 대화방 목록 · 닫기. 대화 내용은 주지 않는다 (신고 근거로만 열람) */
@Service
@RequiredArgsConstructor
public class AdminMatchService {

    private final RoomRepository roomRepository;
    private final MemberRepository memberRepository;
    private final AdminRepository adminRepository;

    public PageResult<AdminRoomDto> list(String status, Integer page, Integer size) {
        int p = PageResult.page(page);
        int s = PageResult.size(size);
        List<RoomsRecord> rooms = roomRepository.adminList(status, p, s);
        Set<String> ids = new HashSet<>();
        rooms.forEach(r -> {
            ids.add(r.getMemberA());
            ids.add(r.getMemberB());
        });
        Map<String, MembersRecord> members = memberRepository.findAll(ids);
        return new PageResult<>(rooms.stream().map(r -> new AdminRoomDto(r.getRoomsId(), r.getType(), r.getStatus(),
                AdminViews.who(members, r.getMemberA()), AdminViews.who(members, r.getMemberB()), r.getMessageCount(),
                Times.iso(r.getInsertDttm()), Times.iso(r.getLastMessageDttm()))).toList(), p, s, roomRepository.adminCount(status));
    }

    public void close(String id, AdminCtx ctx) {
        if (roomRepository.find(id) == null) {
            throw new DomainException(ApiError.NOT_FOUND);
        }
        roomRepository.closeByAdmin(id);
        adminRepository.audit(ctx.id(), Audit.ROOM_CLOSE, "ROOM", id, null, ctx.ip());
    }
}
