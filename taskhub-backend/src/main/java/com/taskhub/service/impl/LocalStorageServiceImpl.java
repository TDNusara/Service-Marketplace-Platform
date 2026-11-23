package com.taskhub.service.impl;

import com.taskhub.exception.FileStorageException;
import com.taskhub.exception.ResourceNotFoundException;
import com.taskhub.service.StorageService;
import jakarta.annotation.PostConstruct;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.io.Resource;
import org.springframework.core.io.UrlResource;
import org.springframework.stereotype.Service;
import org.springframework.util.StringUtils;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.net.MalformedURLException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.nio.file.StandardCopyOption;
import java.util.Arrays;
import java.util.HashSet;
import java.util.Set;
import java.util.UUID;

@Slf4j
@Service
public class LocalStorageServiceImpl implements StorageService {

    @Value("${file.upload-dir:uploads}")
    private String uploadDir;

    private Path rootLocation;

    private static final Set<String> ALLOWED_EXTENSIONS = new HashSet<>(Arrays.asList(
            "pdf", "doc", "docx", "ppt", "pptx", "xls", "xlsx", "zip", "jpg", "jpeg", "png"
    ));

    @PostConstruct
    public void init() {
        this.rootLocation = Paths.get(uploadDir).toAbsolutePath().normalize();
        try {
            Files.createDirectories(this.rootLocation);
            log.info("File upload storage directory initialized at: {}", this.rootLocation);
        } catch (IOException e) {
            throw new FileStorageException("Could not initialize upload storage location", e);
        }
    }

    @Override
    public String storeFile(MultipartFile file, String subDirectory) {
        if (file.isEmpty()) {
            throw new FileStorageException("Failed to store empty file");
        }

        String rawOriginalName = StringUtils.cleanPath(file.getOriginalFilename() != null ? file.getOriginalFilename() : "file");

        // Prevent path traversal
        if (rawOriginalName.contains("..")) {
            throw new FileStorageException("Filename contains invalid path sequence: " + rawOriginalName);
        }

        // Validate file extension
        String extension = getFileExtension(rawOriginalName).toLowerCase();
        if (!ALLOWED_EXTENSIONS.contains(extension)) {
            throw new FileStorageException("File extension '." + extension + "' is not permitted. Allowed: " + ALLOWED_EXTENSIONS);
        }

        // Generate safe unique filename: <uuid>-<sanitized-filename>
        String sanitizedName = rawOriginalName.replaceAll("[^a-zA-Z0-9._-]", "_");
        String storedFileName = UUID.randomUUID() + "-" + sanitizedName;

        try {
            Path targetDir = (subDirectory != null && !subDirectory.isBlank())
                    ? this.rootLocation.resolve(subDirectory).normalize()
                    : this.rootLocation;

            Files.createDirectories(targetDir);

            Path targetPath = targetDir.resolve(storedFileName);
            Files.copy(file.getInputStream(), targetPath, StandardCopyOption.REPLACE_EXISTING);

            return storedFileName;
        } catch (IOException ex) {
            throw new FileStorageException("Failed to store file " + rawOriginalName, ex);
        }
    }

    @Override
    public Resource loadFileAsResource(String storedFileName, String subDirectory) {
        try {
            Path targetDir = (subDirectory != null && !subDirectory.isBlank())
                    ? this.rootLocation.resolve(subDirectory).normalize()
                    : this.rootLocation;

            Path filePath = targetDir.resolve(storedFileName).normalize();

            // Extra security check: ensure resolved path is within targetDir
            if (!filePath.startsWith(this.rootLocation)) {
                throw new FileStorageException("Cannot access file outside current storage directory");
            }

            Resource resource = new UrlResource(filePath.toUri());
            if (resource.exists() && resource.isReadable()) {
                return resource;
            } else {
                throw new ResourceNotFoundException("File not found or not readable: " + storedFileName);
            }
        } catch (MalformedURLException ex) {
            throw new ResourceNotFoundException("File path invalid: " + storedFileName);
        }
    }

    @Override
    public void deleteFile(String storedFileName, String subDirectory) {
        try {
            Path targetDir = (subDirectory != null && !subDirectory.isBlank())
                    ? this.rootLocation.resolve(subDirectory).normalize()
                    : this.rootLocation;

            Path filePath = targetDir.resolve(storedFileName).normalize();
            Files.deleteIfExists(filePath);
        } catch (IOException ex) {
            log.error("Could not delete file: {}", storedFileName, ex);
        }
    }

    private String getFileExtension(String filename) {
        int lastIndex = filename.lastIndexOf('.');
        if (lastIndex == -1 || lastIndex == filename.length() - 1) {
            return "";
        }
        return filename.substring(lastIndex + 1);
    }
}
