package com.bankflow.audit.audit;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

public interface AuditLogRepository extends JpaRepository<AuditLog, Long> {
	Optional<AuditLog> findByCorrelationId(String correlationId);
}
