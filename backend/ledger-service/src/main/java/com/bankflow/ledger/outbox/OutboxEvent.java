package com.bankflow.ledger.outbox;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

import java.time.Duration;
import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "outbox_events")
public class OutboxEvent {
	@Id
	@Column(length = 36)
	private String id;

	@Column(nullable = false, length = 80)
	private String aggregateType;

	@Column(length = 120)
	private String aggregateId;

	@Column(nullable = false, length = 120)
	private String eventType;

	@Column(nullable = false, length = 120)
	private String routingKey;

	@Column(nullable = false, columnDefinition = "TEXT")
	private String payload;

	@Enumerated(EnumType.STRING)
	@Column(nullable = false, length = 30)
	private OutboxEventStatus status;

	@Column(nullable = false)
	private int attemptCount;

	@Column(length = 500)
	private String lastError;

	@Column(nullable = false)
	private Instant createdAt;

	@Column(nullable = false)
	private Instant nextAttemptAt;

	private Instant publishedAt;

	protected OutboxEvent() {
	}

	private OutboxEvent(
			String id,
			String aggregateType,
			String aggregateId,
			String eventType,
			String routingKey,
			String payload,
			Instant now
	) {
		this.id = id;
		this.aggregateType = aggregateType;
		this.aggregateId = aggregateId;
		this.eventType = eventType;
		this.routingKey = routingKey;
		this.payload = payload;
		this.status = OutboxEventStatus.PENDING;
		this.attemptCount = 0;
		this.createdAt = now;
		this.nextAttemptAt = now;
	}

	public static OutboxEvent pending(String aggregateType, String aggregateId, String eventType, String routingKey, String payload) {
		return new OutboxEvent(UUID.randomUUID().toString(), aggregateType, aggregateId, eventType, routingKey, payload, Instant.now());
	}

	public void markPublished() {
		this.status = OutboxEventStatus.PUBLISHED;
		this.publishedAt = Instant.now();
		this.lastError = null;
	}

	public void markFailed(String error, Duration retryDelay) {
		this.status = OutboxEventStatus.FAILED;
		this.attemptCount++;
		this.lastError = error;
		this.nextAttemptAt = Instant.now().plus(retryDelay);
	}

	public String getId() {
		return id;
	}

	public String getAggregateType() {
		return aggregateType;
	}

	public String getAggregateId() {
		return aggregateId;
	}

	public String getEventType() {
		return eventType;
	}

	public String getRoutingKey() {
		return routingKey;
	}

	public String getPayload() {
		return payload;
	}

	public OutboxEventStatus getStatus() {
		return status;
	}

	public int getAttemptCount() {
		return attemptCount;
	}

	public String getLastError() {
		return lastError;
	}

	public Instant getCreatedAt() {
		return createdAt;
	}

	public Instant getNextAttemptAt() {
		return nextAttemptAt;
	}

	public Instant getPublishedAt() {
		return publishedAt;
	}
}
