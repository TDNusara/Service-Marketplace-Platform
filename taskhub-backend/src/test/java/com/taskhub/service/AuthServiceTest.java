package com.taskhub.service;

import com.taskhub.dto.request.RegisterRequest;
import com.taskhub.dto.response.AuthResponse;
import com.taskhub.entity.User;
import com.taskhub.entity.enums.Role;
import com.taskhub.exception.DuplicateResourceException;
import com.taskhub.repository.UserRepository;
import com.taskhub.repository.WorkerProfileRepository;
import com.taskhub.security.jwt.JwtTokenProvider;
import com.taskhub.service.impl.AuthServiceImpl;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.crypto.password.PasswordEncoder;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class AuthServiceTest {

    @Mock
    private UserRepository userRepository;

    @Mock
    private WorkerProfileRepository workerProfileRepository;

    @Mock
    private PasswordEncoder passwordEncoder;

    @Mock
    private AuthenticationManager authenticationManager;

    @Mock
    private JwtTokenProvider tokenProvider;

    @InjectMocks
    private AuthServiceImpl authService;

    private RegisterRequest customerRegisterRequest;

    @BeforeEach
    void setUp() {
        customerRegisterRequest = RegisterRequest.builder()
                .fullName("John Doe")
                .email("john@example.com")
                .password("Password@123")
                .role(Role.CUSTOMER)
                .build();
    }

    @Test
    @DisplayName("Should successfully register customer and return JWT")
    void register_success() {
        when(userRepository.existsByEmail("john@example.com")).thenReturn(false);
        when(passwordEncoder.encode(any())).thenReturn("hashedPassword");

        User savedUser = User.builder()
                .id(1L)
                .fullName("John Doe")
                .email("john@example.com")
                .password("hashedPassword")
                .role(Role.CUSTOMER)
                .build();
        when(userRepository.save(any(User.class))).thenReturn(savedUser);

        Authentication auth = mock(Authentication.class);
        when(authenticationManager.authenticate(any(UsernamePasswordAuthenticationToken.class))).thenReturn(auth);
        when(tokenProvider.generateToken(auth)).thenReturn("mock.jwt.token");

        AuthResponse response = authService.register(customerRegisterRequest);

        assertNotNull(response);
        assertEquals("mock.jwt.token", response.getToken());
        assertEquals("john@example.com", response.getEmail());
        assertEquals(Role.CUSTOMER, response.getRole());
        verify(userRepository, times(1)).save(any(User.class));
    }

    @Test
    @DisplayName("Should reject registration if email is already taken")
    void register_duplicateEmail_throwsDuplicateResourceException() {
        when(userRepository.existsByEmail("john@example.com")).thenReturn(true);

        assertThrows(DuplicateResourceException.class, () -> authService.register(customerRegisterRequest));
        verify(userRepository, never()).save(any(User.class));
    }

    @Test
    @DisplayName("Should prevent self-registration with ADMIN role")
    void register_adminRole_throwsIllegalArgumentException() {
        RegisterRequest adminRequest = RegisterRequest.builder()
                .fullName("Hacker Admin")
                .email("hacker@example.com")
                .password("Password@123")
                .role(Role.ADMIN)
                .build();

        IllegalArgumentException ex = assertThrows(IllegalArgumentException.class, () -> authService.register(adminRequest));
        assertTrue(ex.getMessage().contains("Admin accounts cannot be self-registered"));
    }
}
