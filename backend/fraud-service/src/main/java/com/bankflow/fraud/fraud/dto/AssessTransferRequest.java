package com.bankflow.fraud.fraud.dto;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import java.math.BigDecimal;
import java.time.Instant;

public record AssessTransferRequest(
		@NotNull(message = "Actor user id is required")
		Long actorUserId,

		@NotNull(message = "Sender account id is required")
		Long senderAccountId,

		@NotNull(message = "Receiver account id is required")
		Long receiverAccountId,

		@NotBlank(message = "Reference number is required")
		String referenceNumber,

		@NotNull(message = "Amount is required")
		@DecimalMin(value = "0.01", message = "Amount must be positive")
		BigDecimal amount,

		Instant senderAccountCreatedAt,

		long recentTransferCount
) {
}
