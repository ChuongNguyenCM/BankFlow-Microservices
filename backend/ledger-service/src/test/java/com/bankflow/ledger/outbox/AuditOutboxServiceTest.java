package com.bankflow.ledger.outbox;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;

class AuditOutboxServiceTest {
	private final OutboxEventRepository outboxEventRepository = mock(OutboxEventRepository.class);
	private final ObjectMapper objectMapper = new ObjectMapper().findAndRegisterModules();
	private final AuditOutboxService auditOutboxService = new AuditOutboxService(
			outboxEventRepository,
			objectMapper,
			"audit.log.created"
	);

	@Test
	void recordAuditWritesPendingOutboxEvent() throws Exception {
		auditOutboxService.recordAudit(7L, "DEPOSIT_SUCCESS", "TRANSACTION", 55L, "Deposit completed");

		ArgumentCaptor<OutboxEvent> eventCaptor = ArgumentCaptor.forClass(OutboxEvent.class);
		verify(outboxEventRepository).save(eventCaptor.capture());
		OutboxEvent event = eventCaptor.getValue();
		JsonNode payload = objectMapper.readTree(event.getPayload());

		assertThat(event.getAggregateType()).isEqualTo("TRANSACTION");
		assertThat(event.getAggregateId()).isEqualTo("55");
		assertThat(event.getEventType()).isEqualTo("AuditLogCreated");
		assertThat(event.getRoutingKey()).isEqualTo("audit.log.created");
		assertThat(event.getStatus()).isEqualTo(OutboxEventStatus.PENDING);
		assertThat(payload.get("actorUserId").asLong()).isEqualTo(7L);
		assertThat(payload.get("action").asText()).isEqualTo("DEPOSIT_SUCCESS");
		assertThat(payload.get("entityType").asText()).isEqualTo("TRANSACTION");
		assertThat(payload.get("entityId").asText()).isEqualTo("55");
		assertThat(payload.get("details").asText()).isEqualTo("Deposit completed");
		assertThat(payload.get("correlationId").asText()).isEqualTo(payload.get("eventId").asText());
	}
}
