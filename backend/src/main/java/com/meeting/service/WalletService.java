package com.meeting.service;

import java.util.List;

import com.meeting.dto.request.site.ShopRequest;
import com.meeting.dto.response.site.ShopDto;
import com.meeting.jooq.tables.records.PacksRecord;
import com.meeting.repository.WalletRepository;
import com.meeting.service.infra.ReceiptVerifier;
import com.meeting.service.rule.QuotaRule;
import com.meeting.utils.ApiError;
import com.meeting.utils.DomainException;
import com.meeting.utils.Hashes;
import com.meeting.utils.Times;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;

/**
 * 사용량 · 충전 (docs/api.md 3-5 · 06_정책 4장) — 매일 무료분 먼저, 다 쓰면 산 개수. 구독 아님.
 * 충전은 스토어 영수증을 서버가 확인한 뒤에만 지급하고, 같은 영수증은 두 번 지급하지 않는다.
 */
@Service
@RequiredArgsConstructor
public class WalletService {

    private final WalletRepository walletRepository;
    private final ReceiptVerifier receiptVerifier;
    private final SettingsService settings;

    public QuotaRule.Quota quota(String me) {
        return QuotaRule.quota(walletRepository.read(me), Times.today(), settings.freeLikes(), settings.freeRandom());
    }

    public List<ShopDto.Pack> packs() {
        return walletRepository.packsOnSale().stream().map(WalletService::pack).toList();
    }

    static ShopDto.Pack pack(PacksRecord p) {
        return new ShopDto.Pack(p.getPacksId(), p.getKind(), p.getAmount(), p.getPrice(), p.getTag());
    }

    /** 좋아요 1번 차감 — 없으면 2003. 부르는 쪽 트랜잭션 안에서 */
    @Transactional(propagation = Propagation.MANDATORY)
    public void spendLike(String me) {
        QuotaRule.Wallet next = QuotaRule.spendLike(walletRepository.lock(me), Times.today(), settings.freeLikes());
        if (next == null) {
            throw new DomainException(ApiError.NO_QUOTA);
        }
        walletRepository.save(me, next);
    }

    @Transactional(propagation = Propagation.MANDATORY)
    public void spendRandom(String me) {
        QuotaRule.Wallet next = QuotaRule.spendRandom(walletRepository.lock(me), Times.today(), settings.freeRandom());
        if (next == null) {
            throw new DomainException(ApiError.NO_QUOTA);
        }
        walletRepository.save(me, next);
    }

    @Transactional
    public QuotaRule.Quota purchase(String me, ShopRequest.Purchase req) {
        PacksRecord pack = walletRepository.pack(req.packId());
        if (pack == null || !Boolean.TRUE.equals(pack.getIsOn())) {
            throw new DomainException(ApiError.NOT_FOUND, "판매하지 않는 상품이에요", null);
        }
        String receiptHash = Hashes.sha256(req.platform() + ":" + req.receipt());
        if (walletRepository.receiptUsed(receiptHash) || !receiptVerifier.verify(req.platform(), pack.getPacksId(), req.receipt())) {
            throw new DomainException(ApiError.RECEIPT_INVALID);
        }
        walletRepository.insertPurchase(me, pack, req.platform(), receiptHash);
        walletRepository.save(me, QuotaRule.add(walletRepository.lock(me), Times.today(), pack.getKind(), pack.getAmount()));
        return quota(me);
    }
}
