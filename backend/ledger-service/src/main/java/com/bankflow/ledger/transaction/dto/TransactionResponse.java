package com.bankflow.ledger.transaction.dto;

import com.bankflow.ledger.transaction.TransactionStatus;
import com.bankflow.ledger.transaction.TransactionType;
import java.time.Instant;

public record TransactionResponse(
		Long id,
		String referenceNumber,
		Long actorUserId,
		TransactionType type,
		String amount,
		String currency,
		TransactionStatus status,
		String description,
		String failureReason,
		Long senderAccountId,
		Long receiverAccountId,
		String senderAccountNumberSnapshot,
		String receiverAccountNumberSnapshot,
		Instant createdAt,
		Instant completedAt
) {
}
