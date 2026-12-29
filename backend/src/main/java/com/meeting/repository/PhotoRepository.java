package com.meeting.repository;

import static com.meeting.jooq.Tables.MEMBER_PHOTOS;

import java.util.Collection;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

import com.meeting.jooq.tables.records.MemberPhotosRecord;
import lombok.RequiredArgsConstructor;
import org.jooq.DSLContext;
import org.springframework.stereotype.Repository;

/** 프로필 사진 (MEMBER_PHOTOS) — 지우지 않고 IS_ACTIVE=0 */
@Repository
@RequiredArgsConstructor
public class PhotoRepository {

    private final DSLContext dsl;

    public List<MemberPhotosRecord> list(String memberId) {
        return dsl.selectFrom(MEMBER_PHOTOS)
                .where(MEMBER_PHOTOS.MEMBERS_ID.eq(memberId).and(MEMBER_PHOTOS.IS_ACTIVE.isTrue()))
                .orderBy(MEMBER_PHOTOS.SORT_ORDER.asc(), MEMBER_PHOTOS.INSERT_DTTM.asc()).fetch();
    }

    /** 여러 회원 사진 한 번에 — 회원 id → 사진 (순서대로) */
    public Map<String, List<MemberPhotosRecord>> listAll(Collection<String> memberIds) {
        if (memberIds.isEmpty()) {
            return Map.of();
        }
        return dsl.selectFrom(MEMBER_PHOTOS)
                .where(MEMBER_PHOTOS.MEMBERS_ID.in(memberIds).and(MEMBER_PHOTOS.IS_ACTIVE.isTrue()))
                .orderBy(MEMBER_PHOTOS.SORT_ORDER.asc(), MEMBER_PHOTOS.INSERT_DTTM.asc())
                .fetch().stream().collect(Collectors.groupingBy(MemberPhotosRecord::getMembersId));
    }

    public int count(String memberId) {
        return dsl.fetchCount(MEMBER_PHOTOS, MEMBER_PHOTOS.MEMBERS_ID.eq(memberId).and(MEMBER_PHOTOS.IS_ACTIVE.isTrue()));
    }

    public void insert(String id, String memberId, String fileKey, int order) {
        dsl.insertInto(MEMBER_PHOTOS)
                .set(MEMBER_PHOTOS.MEMBER_PHOTOS_ID, id)
                .set(MEMBER_PHOTOS.MEMBERS_ID, memberId)
                .set(MEMBER_PHOTOS.FILE_KEY, fileKey)
                .set(MEMBER_PHOTOS.SORT_ORDER, order)
                .execute();
    }

    /** 내 사진만 지움 — 바뀐 줄 수 */
    public int deactivate(String id, String memberId) {
        return dsl.update(MEMBER_PHOTOS).set(MEMBER_PHOTOS.IS_ACTIVE, false)
                .where(MEMBER_PHOTOS.MEMBER_PHOTOS_ID.eq(id).and(MEMBER_PHOTOS.MEMBERS_ID.eq(memberId))).execute();
    }

    public void reorder(String memberId, List<String> ids) {
        for (int i = 0; i < ids.size(); i++) {
            dsl.update(MEMBER_PHOTOS).set(MEMBER_PHOTOS.SORT_ORDER, i)
                    .where(MEMBER_PHOTOS.MEMBER_PHOTOS_ID.eq(ids.get(i)).and(MEMBER_PHOTOS.MEMBERS_ID.eq(memberId))).execute();
        }
    }
}
