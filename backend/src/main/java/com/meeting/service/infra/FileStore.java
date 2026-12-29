package com.meeting.service.infra;

import java.io.IOException;
import java.io.InputStream;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.StandardCopyOption;
import java.time.Instant;
import java.util.HexFormat;
import java.util.Set;

import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;

import com.meeting.config.AppProperties;
import com.meeting.utils.ApiError;
import com.meeting.utils.DomainException;
import com.meeting.utils.Ids;
import org.springframework.stereotype.Component;
import org.springframework.web.multipart.MultipartFile;

/**
 * 사진 · 동영상 저장 — 지금은 서버 디스크(app.storage.root). 본 개발은 오브젝트 스토리지(S3 호환) + CDN 서명 주소로 바꾼다.
 * 내려 줄 때는 10분짜리 서명 주소(/api/files/{key}?exp=&sig=)만 준다 — 주소를 알아도 시간이 지나면 못 연다.
 */
@Component
public class FileStore {

    public static final Set<String> IMAGE_TYPES = Set.of("image/jpeg", "image/png", "image/webp", "image/heic");
    public static final Set<String> VIDEO_TYPES = Set.of("video/mp4", "video/quicktime");
    public static final long IMAGE_MAX = 10L * 1024 * 1024;
    public static final long VIDEO_MAX = 100L * 1024 * 1024;
    private static final long URL_SECONDS = 600;

    private final Path root;
    private final byte[] signKey;

    public FileStore(AppProperties props) {
        this.root = Path.of(props.storage().root()).toAbsolutePath().normalize();
        this.signKey = ("file-url:" + props.encKey()).getBytes(StandardCharsets.UTF_8);
    }

    /** 형식 · 용량 검사 뒤 저장 → 저장 키 (folder/uuid.확장자) */
    public String save(MultipartFile file, String folder, boolean video) {
        String type = file.getContentType() == null ? "" : file.getContentType();
        boolean ok = video ? VIDEO_TYPES.contains(type) && file.getSize() <= VIDEO_MAX : IMAGE_TYPES.contains(type) && file.getSize() <= IMAGE_MAX;
        if (!ok || file.isEmpty()) {
            throw new DomainException(ApiError.FILE_INVALID);
        }
        String ext = switch (type) {
            case "image/png" -> "png";
            case "image/webp" -> "webp";
            case "image/heic" -> "heic";
            case "video/mp4" -> "mp4";
            case "video/quicktime" -> "mov";
            default -> "jpg";
        };
        String key = folder + "/" + Ids.newId() + "." + ext;
        Path target = resolve(key);
        try (InputStream in = file.getInputStream()) {
            Files.createDirectories(target.getParent());
            Files.copy(in, target, StandardCopyOption.REPLACE_EXISTING);
        } catch (IOException e) {
            throw new IllegalStateException("파일 저장 실패", e);
        }
        return key;
    }

    /** 시간 제한 주소 — 키가 없으면 null */
    public String url(String key) {
        if (key == null) {
            return null;
        }
        long exp = Instant.now().getEpochSecond() + URL_SECONDS;
        return "/api/files/" + key + "?exp=" + exp + "&sig=" + sign(key, exp);
    }

    public boolean verify(String key, long exp, String sig) {
        return exp >= Instant.now().getEpochSecond() && java.security.MessageDigest.isEqual(sign(key, exp).getBytes(StandardCharsets.UTF_8),
                sig == null ? new byte[0] : sig.getBytes(StandardCharsets.UTF_8));
    }

    /** 저장소 밖을 가리키는 키(../)는 막는다 */
    public Path resolve(String key) {
        Path p = root.resolve(key).normalize();
        if (!p.startsWith(root)) {
            throw new DomainException(ApiError.NOT_FOUND);
        }
        return p;
    }

    private String sign(String key, long exp) {
        try {
            Mac mac = Mac.getInstance("HmacSHA256");
            mac.init(new SecretKeySpec(signKey, "HmacSHA256"));
            return HexFormat.of().formatHex(mac.doFinal((key + ":" + exp).getBytes(StandardCharsets.UTF_8))).substring(0, 32);
        } catch (Exception e) {
            throw new IllegalStateException(e);
        }
    }
}
