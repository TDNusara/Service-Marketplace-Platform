package com.taskhub.service;

import com.taskhub.dto.response.OrderFileResponse;
import com.taskhub.entity.OrderFile;
import com.taskhub.entity.enums.FileCategory;
import org.springframework.core.io.Resource;
import org.springframework.web.multipart.MultipartFile;

import java.util.List;

public interface OrderFileService {

    List<OrderFileResponse> uploadFiles(Long orderId, List<MultipartFile> files, FileCategory category, String userEmail);

    Resource loadFileForDownload(Long fileId, String userEmail);

    OrderFile getFileMetadata(Long fileId, String userEmail);

    List<OrderFileResponse> getOrderFiles(Long orderId, String userEmail);
}
