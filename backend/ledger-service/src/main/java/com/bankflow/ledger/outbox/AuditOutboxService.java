package com.bankflow.ledger.outbox;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import java.time.Instant;
import java.util.UUID;

@Service
public class AuditOutboxService {
	private static final String AGGREGATE_TYPE = "TRANSACTION";
	private static final String EVENT_TYPE = "AuditLogCreated";

	private final OutboxEventRepository outboxEventRepository;
	private final ObjectMapper objectMapper;
	private final String auditRoutingKey;

	public AuditOutboxService(
			OutboxEventRepository outboxEventRepository,
			ObjectMapper objectMapper,
			@Value("${bankflow.rabbitmq.audit-routing-key}") String auditRoutingKey
	) {
		this.outboxEventRepository = outboxEventRepository;
		this.objectMapper = objectMapper;
		this.auditRoutingKey = auditRoutingKey;
	}

	public void recordAudit(Long actorUserId, String action, String entityType, Long entityId, String details) {
		String eventId = UUID.randomUUID().toString();
		AuditLogCreatedEvent event = new AuditLogCreatedEvent(
				eventId,
				Instant.now(),
				actorUserId,
				action,
				entityType,
				entityId == null ? null : entityId.toString(),
				details,
				eventId
		);
		outboxEventRepository.save(OutboxEvent.pending(
				AGGREGATE_TYPE,
				event.entityId(),
				EVENT_TYPE,
				auditRoutingKey,
				writePayload(event)
		));
	}

	private String writePayload(AuditLogCreatedEvent event) {
		try {
			return objectMapper.writeValueAsString(event);
		} catch (JsonProcessingException exception) {
			throw new IllegalStateException("Could not serialize audit outbox event", exception);
		}
	}

	public record AuditLogCreatedEvent(
			String eventId,
			Instant occurredAt,
			Long actorUserId,
			String action,
			String entityType,
			String entityId,
			String details,
			String correlationId
	) {
	}
}
