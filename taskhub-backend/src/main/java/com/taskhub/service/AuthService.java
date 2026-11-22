package com.taskhub.service;

import com.taskhub.dto.request.LoginRequest;
import com.taskhub.dto.request.RegisterRequest;
import com.taskhub.dto.response.AuthResponse;
import com.taskhub.dto.response.UserResponse;

public interface AuthService {

    AuthResponse register(RegisterRequest request);

    AuthResponse login(LoginRequest request);

    UserResponse getCurrentUser();
}
