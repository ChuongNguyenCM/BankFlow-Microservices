package com.bankflow.ledger.outbox;

public enum OutboxEventStatus {
	PENDING,
	PUBLISHED,
	FAILED
}
