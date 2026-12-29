package com.meeting.repository;

import static com.meeting.jooq.Tables.PACKS;
import static com.meeting.jooq.Tables.PURCHASES;
import static com.meeting.jooq.Tables.WALLETS;

import java.time.LocalDateTime;
import java.util.List;

import com.meeting.jooq.tables.records.PacksRecord;
import com.meeting.jooq.tables.records.PurchasesRecord;
import com.meeting.jooq.tables.records.WalletsRecord;
import com.meeting.service.rule.QuotaRule;
import com.meeting.utils.Ids;
import lombok.RequiredArgsConstructor;
import org.jooq.DSLContext;
import org.jooq.impl.DSL;
import org.springframework.stereotype.Repository;

/** 사용량 지갑 (WALLETS) · 충전 상품 (PACKS) · 충전 기록 (PURCHASES) */
@Repository
@RequiredArgsConstructor
public class WalletRepository {

    private final DSLContext dsl;

    /** 지갑 — 없으면 만들고, 바꿀 거면 같은 트랜잭션에서 잠근다 (FOR UPDATE · 동시에 두 번 쓰기 막기) */
    public QuotaRule.Wallet lock(String memberId) {
        dsl.insertInto(WALLETS).set(WALLETS.MEMBERS_ID, memberId).onDuplicateKeyIgnore().execute();
        WalletsRecord r = dsl.selectFrom(WALLETS).where(WALLETS.MEMBERS_ID.eq(memberId)).forUpdate().fetchOne();
        return toWallet(r);
    }

    public QuotaRule.Wallet read(String memberId) {
        WalletsRecord r = dsl.selectFrom(WALLETS).where(WALLETS.MEMBERS_ID.eq(memberId)).fetchOne();
        return r == null ? new QuotaRule.Wallet(null, 0, 0, 0, 0) : toWallet(r);
    }

    private static QuotaRule.Wallet toWallet(WalletsRecord r) {
        return new QuotaRule.Wallet(r.getFreeDate(), r.getFreeLikesUsed(), r.getFreeRandomUsed(), r.getHearts(), r.getTickets());
    }

    public void save(String memberId, QuotaRule.Wallet w) {
        dsl.update(WALLETS)
                .set(WALLETS.FREE_DATE, w.freeDate())
                .set(WALLETS.FREE_LIKES_USED, w.freeLikesUsed())
                .set(WALLETS.FREE_RANDOM_USED, w.freeRandomUsed())
                .set(WALLETS.HEARTS, w.hearts())
                .set(WALLETS.TICKETS, w.tickets())
                .where(WALLETS.MEMBERS_ID.eq(memberId)).execute();
    }

    /* ---------- 상품 ---------- */

    public List<PacksRecord> packs() {
        return dsl.selectFrom(PACKS).where(PACKS.IS_ACTIVE.isTrue()).orderBy(PACKS.SORT_ORDER.asc()).fetch();
    }

    public List<PacksRecord> packsOnSale() {
        return dsl.selectFrom(PACKS).where(PACKS.IS_ACTIVE.isTrue().and(PACKS.IS_ON.isTrue())).orderBy(PACKS.SORT_ORDER.asc()).fetch();
    }

    public PacksRecord pack(String id) {
        return dsl.selectFrom(PACKS).where(PACKS.PACKS_ID.eq(id).and(PACKS.IS_ACTIVE.isTrue())).fetchOne();
    }

    /** 관리자 저장 — 보낸 목록대로 넣거나 고치고, 목록에 없는 상품은 IS_ACTIVE=0 */
    public void savePacks(List<PacksRecord> list) {
        for (int i = 0; i < list.size(); i++) {
            PacksRecord p = list.get(i);
            dsl.insertInto(PACKS)
                    .set(PACKS.PACKS_ID, p.getPacksId())
                    .set(PACKS.KIND, p.getKind())
                    .set(PACKS.AMOUNT, p.getAmount())
                    .set(PACKS.PRICE, p.getPrice())
                    .set(PACKS.TAG, p.getTag())
                    .set(PACKS.IS_ON, p.getIsOn())
                    .set(PACKS.SORT_ORDER, i)
                    .onDuplicateKeyUpdate()
                    .set(PACKS.KIND, p.getKind())
                    .set(PACKS.AMOUNT, p.getAmount())
                    .set(PACKS.PRICE, p.getPrice())
                    .set(PACKS.TAG, p.getTag())
                    .set(PACKS.IS_ON, p.getIsOn())
                    .set(PACKS.SORT_ORDER, i)
                    .set(PACKS.IS_ACTIVE, true)
                    .execute();
        }
        List<String> keep = list.stream().map(PacksRecord::getPacksId).toList();
        dsl.update(PACKS).set(PACKS.IS_ACTIVE, false).where(keep.isEmpty() ? DSL.trueCondition() : PACKS.PACKS_ID.notIn(keep)).execute();
    }

    /* ---------- 충전 기록 ---------- */

    public boolean receiptUsed(String receiptHash) {
        return dsl.fetchExists(PURCHASES, PURCHASES.RECEIPT_HASH.eq(receiptHash));
    }

    public void insertPurchase(String memberId, PacksRecord pack, String platform, String receiptHash) {
        dsl.insertInto(PURCHASES)
                .set(PURCHASES.PURCHASES_ID, Ids.newId())
                .set(PURCHASES.MEMBERS_ID, memberId)
                .set(PURCHASES.PACKS_ID, pack.getPacksId())
                .set(PURCHASES.KIND, pack.getKind())
                .set(PURCHASES.AMOUNT, pack.getAmount())
                .set(PURCHASES.PRICE, pack.getPrice())
                .set(PURCHASES.PLATFORM, platform)
                .set(PURCHASES.RECEIPT_HASH, receiptHash)
                .execute();
    }

    public List<PurchasesRecord> purchases(int page, int size) {
        return dsl.selectFrom(PURCHASES).orderBy(PURCHASES.INSERT_DTTM.desc()).limit(size).offset(page * size).fetch();
    }

    public long purchaseCount() {
        return dsl.fetchCount(PURCHASES);
    }

    public int revenueSince(LocalDateTime since) {
        Integer v = dsl.select(DSL.sum(PURCHASES.PRICE).cast(Integer.class)).from(PURCHASES)
                .where(PURCHASES.INSERT_DTTM.ge(since).and(PURCHASES.STATUS.eq("PAID"))).fetchOne(0, Integer.class);
        return v == null ? 0 : v;
    }
}
