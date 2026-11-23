package com.taskhub.controller;

import com.taskhub.dto.response.ApiResponse;
import com.taskhub.dto.response.OrderFileResponse;
import com.taskhub.entity.OrderFile;
import com.taskhub.entity.enums.FileCategory;
import com.taskhub.service.OrderFileService;
import lombok.RequiredArgsConstructor;
import org.springframework.core.io.Resource;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.util.List;

@RestController
@RequestMapping("/api/orders")
@RequiredArgsConstructor
public class OrderFileController {

    private final OrderFileService orderFileService;

    @PostMapping(value = "/{orderId}/files", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<ApiResponse<List<OrderFileResponse>>> uploadFiles(
            Authentication authentication,
            @PathVariable Long orderId,
            @RequestParam("files") List<MultipartFile> files,
            @RequestParam("category") FileCategory category
    ) {
        List<OrderFileResponse> responses = orderFileService.uploadFiles(
                orderId, files, category, authentication.getName()
        );
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.success("Files uploaded successfully", responses));
    }

    @GetMapping("/{orderId}/files")
    public ResponseEntity<ApiResponse<List<OrderFileResponse>>> getOrderFiles(
            Authentication authentication,
            @PathVariable Long orderId
    ) {
        List<OrderFileResponse> responses = orderFileService.getOrderFiles(orderId, authentication.getName());
        return ResponseEntity.ok(ApiResponse.success("Order files retrieved successfully", responses));
    }

    @GetMapping("/files/{fileId}/download")
    public ResponseEntity<Resource> downloadFile(
            Authentication authentication,
            @PathVariable Long fileId
    ) {
        OrderFile fileMetadata = orderFileService.getFileMetadata(fileId, authentication.getName());
        Resource resource = orderFileService.loadFileForDownload(fileId, authentication.getName());

        String contentType = fileMetadata.getFileType() != null ? fileMetadata.getFileType() : MediaType.APPLICATION_OCTET_STREAM_VALUE;

        return ResponseEntity.ok()
                .contentType(MediaType.parseMediaType(contentType))
                .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=\"" + fileMetadata.getOriginalFileName() + "\"")
                .body(resource);
    }
}
