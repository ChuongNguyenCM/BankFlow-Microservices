package com.bankflow.audit.audit;

import com.bankflow.audit.audit.dto.AuditLogRequest;
import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.springframework.amqp.rabbit.annotation.RabbitListener;
import org.springframework.stereotype.Component;

import java.time.Instant;

@Component
public class AuditLogEventListener {
	private final AuditLogService auditLogService;
	private final ObjectMapper objectMapper;

	public AuditLogEventListener(AuditLogService auditLogService, ObjectMapper objectMapper) {
		this.auditLogService = auditLogService;
		this.objectMapper = objectMapper;
	}

	@RabbitListener(queues = "${bankflow.rabbitmq.audit-queue}")
	public void handle(String payload) {
		AuditLogCreatedEvent event = readEvent(payload);
		auditLogService.recordIfAbsent(new AuditLogRequest(
				event.actorUserId(),
				event.action(),
				event.entityType(),
				event.entityId(),
				event.details(),
				event.correlationId()
		));
	}

	private AuditLogCreatedEvent readEvent(String payload) {
		try {
			return objectMapper.readValue(payload, AuditLogCreatedEvent.class);
		} catch (JsonProcessingException exception) {
			throw new IllegalArgumentException("Invalid audit event payload", exception);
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
