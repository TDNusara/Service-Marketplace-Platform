package com.taskhub.dto.response;

import com.taskhub.entity.enums.FileCategory;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class OrderFileResponse {

    private Long id;
    private Long orderId;
    private String originalFileName;
    private String fileType;
    private Long fileSize;
    private FileCategory fileCategory;
    private Long uploadedByUserId;
    private String uploadedByName;
    private String downloadUrl;
    private LocalDateTime createdAt;
}
