package com.taskhub.config;

import org.springframework.context.annotation.Configuration;
import org.springframework.data.jpa.repository.config.EnableJpaAuditing;

/**
 * Enables Spring Data JPA Auditing so @CreatedDate and @LastModifiedDate
 * automatically populate timestamps when entities are persisted or updated.
 */
@Configuration
@EnableJpaAuditing
public class JpaAuditingConfig {
}
