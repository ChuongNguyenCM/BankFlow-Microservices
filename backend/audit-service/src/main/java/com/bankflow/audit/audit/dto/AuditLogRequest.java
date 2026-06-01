package com.bankflow.audit.audit.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record AuditLogRequest(
		Long actorUserId,

		@NotBlank(message = "Action is required")
		@Size(max = 80, message = "Action must be at most 80 characters")
		String action,

		@NotBlank(message = "Entity type is required")
		@Size(max = 80, message = "Entity type must be at most 80 characters")
		String entityType,

		@Size(max = 120, message = "Entity id must be at most 120 characters")
		String entityId,

		@Size(max = 500, message = "Details must be at most 500 characters")
		String details,

		@Size(max = 120, message = "Correlation id must be at most 120 characters")
		String correlationId
) {
}
