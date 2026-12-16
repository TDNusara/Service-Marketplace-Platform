package com.taskhub.config;

import com.taskhub.entity.Category;
import com.taskhub.entity.Service;
import com.taskhub.entity.User;
import com.taskhub.entity.WorkerProfile;
import com.taskhub.entity.WorkerService;
import com.taskhub.entity.enums.Role;
import com.taskhub.entity.enums.WorkerApprovalStatus;
import com.taskhub.repository.CategoryRepository;
import com.taskhub.repository.ServiceRepository;
import com.taskhub.repository.UserRepository;
import com.taskhub.repository.WorkerProfileRepository;
import com.taskhub.repository.WorkerServiceRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.CommandLineRunner;
import org.springframework.context.annotation.Configuration;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.List;

/**
 * Seeds default demo accounts (Admin, Customer, Worker) and starter catalog items upon boot if missing.
 */
@Slf4j
@Configuration
@RequiredArgsConstructor
public class DataInitializer implements CommandLineRunner {

    private final UserRepository userRepository;
    private final WorkerProfileRepository workerProfileRepository;
    private final CategoryRepository categoryRepository;
    private final ServiceRepository serviceRepository;
    private final WorkerServiceRepository workerServiceRepository;
    private final PasswordEncoder passwordEncoder;

    @Override
    @Transactional
    public void run(String... args) {
        seedUsers();
        seedCatalog();
    }

    private void seedUsers() {
        if (!userRepository.existsByEmail("admin@taskhub.com")) {
            userRepository.save(User.builder()
                    .fullName("TaskHub System Admin")
                    .email("admin@taskhub.com")
                    .password(passwordEncoder.encode("Admin@123"))
                    .role(Role.ADMIN)
                    .phoneNumber("+1234567890")
                    .isActive(true)
                    .isVerified(true)
                    .build());
            log.info("Default Admin account created: email='admin@taskhub.com'");
        }

        if (!userRepository.existsByEmail("alice@example.com")) {
            userRepository.save(User.builder()
                    .fullName("Alice Johnson")
                    .email("alice@example.com")
                    .password(passwordEncoder.encode("Password@123"))
                    .role(Role.CUSTOMER)
                    .phoneNumber("+1234567891")
                    .isActive(true)
                    .isVerified(true)
                    .build());
            log.info("Demo Customer account created: email='alice@example.com'");
        }

        if (!userRepository.existsByEmail("david@example.com")) {
            User savedWorker = userRepository.save(User.builder()
                    .fullName("David Miller")
                    .email("david@example.com")
                    .password(passwordEncoder.encode("Password@123"))
                    .role(Role.WORKER)
                    .phoneNumber("+1234567892")
                    .isActive(true)
                    .isVerified(true)
                    .build());

            workerProfileRepository.save(WorkerProfile.builder()
                    .user(savedWorker)
                    .bio("Full-stack developer and UI specialist ready to deliver quality work.")
                    .skills(List.of("React", "Spring Boot", "PostgreSQL"))
                    .experienceYears(4)
                    .approvalStatus(WorkerApprovalStatus.APPROVED)
                    .isAvailable(true)
                    .averageRating(0.0)
                    .totalReviews(0)
                    .totalCompletedOrders(0)
                    .build());
            log.info("Demo Worker account created: email='david@example.com'");
        }
    }

    private void seedCatalog() {
        if (categoryRepository.count() > 0 || serviceRepository.count() > 0) {
            return;
        }

        Category devCategory = createCategory(
                "Web & Software Development",
                "Full-stack web apps, REST APIs, bug fixes, and database design."
        );
        Category designCategory = createCategory(
                "UI/UX & Graphic Design",
                "Logos, brand kits, Figma wireframes, and modern web/mobile interfaces."
        );
        Category writingCategory = createCategory(
                "Academic & Technical Writing",
                "API documentation, project reports, proofreading, and structured research."
        );
        Category marketingCategory = createCategory(
                "Digital Marketing & SEO",
                "Technical SEO audits, keyword optimization, and campaign assets."
        );

        Service bugFix = createService(
                "Full-Stack React & Spring Boot Bug Fix",
                "Diagnose and fix frontend TypeScript/React or backend Spring Boot/PostgreSQL bugs with clean tests.",
                "4500.00", 2, devCategory
        );
        Service landingPage = createService(
                "Responsive Business Landing Page",
                "Modern Tailwind CSS + React landing page tailored for mobile and desktop conversion.",
                "25000.00", 5, devCategory
        );
        Service logoDesign = createService(
                "Modern Brand Logo & Identity Kit",
                "Custom minimalist vector logo with color palette, typography guide, and social assets.",
                "8500.00", 3, designCategory
        );
        createService(
                "Mobile App UI Wireframe & Prototype",
                "Interactive multi-screen mobile UI design ready for developer handoff.",
                "30000.00", 6, designCategory
        );
        createService(
                "Technical Documentation & API Guide",
                "Clear README, architecture overview, and OpenAPI endpoint guides for your software project.",
                "7500.00", 3, writingCategory
        );
        createService(
                "Research Paper Proofreading & Formatting",
                "Grammar, clarity, citation consistency, and academic formatting review.",
                "5000.00", 2, writingCategory
        );
        createService(
                "Website SEO Audit & Speed Optimization",
                "Comprehensive Core Web Vitals review, metadata tuning, and actionable ranking checklist.",
                "12000.00", 4, marketingCategory
        );
        createService(
                "Social Media Content & Campaign Pack",
                "Coordinated launch copy and visual templates for multi-channel promotion.",
                "15000.00", 5, marketingCategory
        );

        // Link starter services to demo worker David Miller if present
        userRepository.findByEmail("david@example.com")
                .flatMap(user -> workerProfileRepository.findByUserId(user.getId()))
                .ifPresent(worker -> {
                    linkWorkerService(worker, bugFix, null);
                    linkWorkerService(worker, landingPage, new BigDecimal("22500.00"));
                    linkWorkerService(worker, logoDesign, null);
                });

        log.info("Starter marketplace categories, services, and worker offerings seeded.");
    }

    private Category createCategory(String name, String description) {
        return categoryRepository.save(Category.builder()
                .name(name)
                .description(description)
                .isActive(true)
                .build());
    }

    private Service createService(String title, String description, String basePrice, int deliveryDays, Category category) {
        return serviceRepository.save(Service.builder()
                .title(title)
                .description(description)
                .basePrice(new BigDecimal(basePrice))
                .deliveryTimeDays(deliveryDays)
                .category(category)
                .isActive(true)
                .build());
    }

    private void linkWorkerService(WorkerProfile worker, Service service, BigDecimal customPrice) {
        if (!workerServiceRepository.existsByWorkerProfileIdAndServiceId(worker.getId(), service.getId())) {
            workerServiceRepository.save(WorkerService.builder()
                    .workerProfile(worker)
                    .service(service)
                    .customPrice(customPrice)
                    .isActive(true)
                    .build());
        }
    }
}
