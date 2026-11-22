package com.taskhub.config;

import com.taskhub.entity.User;
import com.taskhub.entity.enums.Role;
import com.taskhub.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.CommandLineRunner;
import org.springframework.context.annotation.Configuration;
import org.springframework.security.crypto.password.PasswordEncoder;

/**
 * Seeds a default Admin user upon first boot if no Admin exists.
 */
@Slf4j
@Configuration
@RequiredArgsConstructor
public class DataInitializer implements CommandLineRunner {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;

    @Override
    public void run(String... args) {
        String adminEmail = "admin@taskhub.com";

        if (!userRepository.existsByEmail(adminEmail)) {
            User admin = User.builder()
                    .fullName("TaskHub System Admin")
                    .email(adminEmail)
                    .password(passwordEncoder.encode("Admin@123"))
                    .role(Role.ADMIN)
                    .phoneNumber("+1234567890")
                    .isActive(true)
                    .isVerified(true)
                    .build();

            userRepository.save(admin);
            log.info("Default Admin account created: email='{}', password='{}'", adminEmail, "Admin@123");
        }
    }
}
