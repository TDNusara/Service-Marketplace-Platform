package com.taskhub.service;

import com.taskhub.dto.request.RevisionRequest;
import com.taskhub.dto.response.RevisionResponse;

import java.util.List;

public interface RevisionService {

    RevisionResponse requestRevision(Long orderId, RevisionRequest request, String customerEmail);

    List<RevisionResponse> getRevisions(Long orderId, String userEmail);
}
