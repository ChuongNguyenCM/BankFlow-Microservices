package com.bankflow.audit.audit;

import com.bankflow.audit.audit.dto.AuditLogRequest;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;

class AuditLogEventListenerTest {
	private final AuditLogService auditLogService = mock(AuditLogService.class);
	private final ObjectMapper objectMapper = new ObjectMapper().findAndRegisterModules();
	private final AuditLogEventListener listener = new AuditLogEventListener(auditLogService, objectMapper);

	@Test
	void handleSavesAuditLogFromRabbitPayload() {
		String payload = """
				{
				  "eventId": "event-1",
				  "occurredAt": "2026-01-02T00:00:00Z",
				  "actorUserId": 7,
				  "action": "TRANSFER_SUCCESS",
				  "entityType": "TRANSACTION",
				  "entityId": "55",
				  "details": "Transfer completed",
				  "correlationId": "event-1"
				}
				""";

		listener.handle(payload);

		ArgumentCaptor<AuditLogRequest> requestCaptor = ArgumentCaptor.forClass(AuditLogRequest.class);
		verify(auditLogService).recordIfAbsent(requestCaptor.capture());
		AuditLogRequest request = requestCaptor.getValue();

		assertThat(request.actorUserId()).isEqualTo(7L);
		assertThat(request.action()).isEqualTo("TRANSFER_SUCCESS");
		assertThat(request.entityType()).isEqualTo("TRANSACTION");
		assertThat(request.entityId()).isEqualTo("55");
		assertThat(request.details()).isEqualTo("Transfer completed");
		assertThat(request.correlationId()).isEqualTo("event-1");
	}
}
