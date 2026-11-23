package com.taskhub.repository;

import com.taskhub.entity.Payment;
import com.taskhub.entity.enums.PaymentStatus;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.Optional;

@Repository
public interface PaymentRepository extends JpaRepository<Payment, Long> {

    Optional<Payment> findByOrderId(Long orderId);

    Optional<Payment> findByTransactionId(String transactionId);

    Page<Payment> findByCustomerId(Long customerId, Pageable pageable);

    Page<Payment> findByPaymentStatus(PaymentStatus status, Pageable pageable);
}
