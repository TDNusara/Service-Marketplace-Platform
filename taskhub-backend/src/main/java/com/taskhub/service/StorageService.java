package com.taskhub.service;

import org.springframework.core.io.Resource;
import org.springframework.web.multipart.MultipartFile;

public interface StorageService {

    /**
     * Stores a file on disk or object store and returns the safe stored filename.
     */
    String storeFile(MultipartFile file, String subDirectory);

    /**
     * Loads a stored file as a Spring Resource for downloading.
     */
    Resource loadFileAsResource(String storedFileName, String subDirectory);

    /**
     * Deletes a stored file.
     */
    void deleteFile(String storedFileName, String subDirectory);
}
