package com.meeting.controller;

import java.nio.file.Files;
import java.nio.file.Path;

import com.meeting.service.infra.FileStore;
import jakarta.servlet.http.HttpServletRequest;
import lombok.RequiredArgsConstructor;
import org.springframework.core.io.FileSystemResource;
import org.springframework.core.io.Resource;
import org.springframework.http.CacheControl;
import org.springframework.http.MediaTypeFactory;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

/**
 * 사진 · 동영상 내려 주기 — 서명이 맞고 시간이 안 지난 주소(/api/files/{key}?exp=&sig=)만. 본 개발은 CDN 서명 주소로 바꾼다.
 */
@RestController
@RequiredArgsConstructor
public class FileController {

    private final FileStore files;

    @GetMapping("/api/files/**")
    public ResponseEntity<Resource> file(HttpServletRequest req, @RequestParam long exp, @RequestParam String sig) {
        String key = req.getRequestURI().substring("/api/files/".length());
        if (!files.verify(key, exp, sig)) {
            return ResponseEntity.status(403).build();
        }
        Path p = files.resolve(key);
        if (!Files.isRegularFile(p)) {
            return ResponseEntity.notFound().build();
        }
        Resource r = new FileSystemResource(p);
        return ResponseEntity.ok()
                .cacheControl(CacheControl.noStore())
                .contentType(MediaTypeFactory.getMediaType(r).orElse(org.springframework.http.MediaType.APPLICATION_OCTET_STREAM))
                .header("X-Content-Type-Options", "nosniff")
                .body(r);
    }
}
