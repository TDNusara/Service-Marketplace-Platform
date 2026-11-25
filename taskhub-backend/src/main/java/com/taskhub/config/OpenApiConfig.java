package com.taskhub.config;

import io.swagger.v3.oas.annotations.OpenAPIDefinition;
import io.swagger.v3.oas.annotations.enums.SecuritySchemeType;
import io.swagger.v3.oas.annotations.info.Contact;
import io.swagger.v3.oas.annotations.info.Info;
import io.swagger.v3.oas.annotations.info.License;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.security.SecurityScheme;
import io.swagger.v3.oas.annotations.servers.Server;
import org.springframework.context.annotation.Configuration;

@Configuration
@OpenAPIDefinition(
        info = @Info(
                title = "TaskHub API — Service Marketplace Platform",
                version = "1.0.0",
                description = "Production RESTful API backend for TaskHub service marketplace. Supports Customer ordering, Worker delivery, Admin oversight, JWT authentication, file storage, and sandbox payments.",
                contact = @Contact(name = "TaskHub Engineering", email = "support@taskhub.com"),
                license = @License(name = "Apache 2.0")
        ),
        security = {
                @SecurityRequirement(name = "bearerAuth")
        },
        servers = {
                @Server(url = "http://localhost:8080", description = "Local Development Server")
        }
)
@SecurityScheme(
        name = "bearerAuth",
        type = SecuritySchemeType.HTTP,
        scheme = "bearer",
        bearerFormat = "JWT",
        description = "Enter JWT Bearer token obtained from POST /api/auth/login or /api/auth/register"
)
public class OpenApiConfig {
}
