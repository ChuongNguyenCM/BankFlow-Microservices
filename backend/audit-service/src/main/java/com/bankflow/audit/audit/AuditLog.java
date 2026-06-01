package com.bankflow.audit.audit;

import jakarta.persistence.*;

import java.time.Instant;

@Entity
@Table(name = "audit_logs")
public class AuditLog {
	@Id
	@GeneratedValue(strategy = GenerationType.IDENTITY)
	private Long id;

	@Column(name = "actor_user_id")
	private Long actorUserId;

	@Column(nullable = false, length = 80)
	private String action;

	@Column(nullable = false, name = "entity_type", length = 80)
	private String entityType;

	@Column(name = "entity_id", length = 120)
	private String entityId;

	@Column(length = 500)
	private String details;

	@Column(name = "correlation_id", length = 120)
	private String correlationId;

	@Column(nullable = false, name = "created_at", updatable = false)
	private Instant createdAt;

	protected AuditLog() {
	}

	public AuditLog(Long actorUserId, String action, String entityType, String entityId, String details, String correlationId) {
		this.actorUserId = actorUserId;
		this.action = action;
		this.entityType = entityType;
		this.entityId = entityId;
		this.details = details;
		this.correlationId = correlationId;
	}

	@PrePersist
	void onCreate() {
		createdAt = Instant.now();
	}

	public Long getId() {
		return id;
	}

	public Long getActorUserId() {
		return actorUserId;
	}

	public String getAction() {
		return action;
	}

	public String getEntityType() {
		return entityType;
	}

	public String getEntityId() {
		return entityId;
	}

	public String getDetails() {
		return details;
	}

	public String getCorrelationId() {
		return correlationId;
	}

	public Instant getCreatedAt() {
		return createdAt;
	}
}
