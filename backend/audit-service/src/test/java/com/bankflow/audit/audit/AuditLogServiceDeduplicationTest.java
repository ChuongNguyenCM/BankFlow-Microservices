package com.bankflow.audit.audit;

import com.bankflow.audit.audit.dto.AuditLogRequest;
import com.bankflow.audit.audit.dto.AuditLogResponse;
import org.junit.jupiter.api.Test;
import org.springframework.test.util.ReflectionTestUtils;

import java.time.Instant;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

class AuditLogServiceDeduplicationTest {
	private final AuditLogRepository auditLogRepository = mock(AuditLogRepository.class);
	private final AuditLogService auditLogService = new AuditLogService(auditLogRepository);

	@Test
	void recordIfAbsentIgnoresDuplicateCorrelationId() {
		AuditLog existing = new AuditLog(
				7L,
				"DEPOSIT_SUCCESS",
				"TRANSACTION",
				"55",
				"Deposit completed",
				"event-1"
		);
		ReflectionTestUtils.setField(existing, "id", 10L);
		ReflectionTestUtils.setField(existing, "createdAt", Instant.parse("2026-01-02T00:00:00Z"));
		when(auditLogRepository.findByCorrelationId("event-1")).thenReturn(Optional.of(existing));

		AuditLogResponse response = auditLogService.recordIfAbsent(new AuditLogRequest(
				7L,
				"DEPOSIT_SUCCESS",
				"TRANSACTION",
				"55",
				"Deposit completed",
				"event-1"
		));

		assertThat(response.id()).isEqualTo(10L);
		assertThat(response.correlationId()).isEqualTo("event-1");
		verify(auditLogRepository, never()).save(org.mockito.ArgumentMatchers.any(AuditLog.class));
	}
}
