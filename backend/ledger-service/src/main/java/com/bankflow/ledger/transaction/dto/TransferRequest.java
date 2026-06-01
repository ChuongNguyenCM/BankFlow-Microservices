package com.bankflow.ledger.transaction.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.math.BigDecimal;

public record TransferRequest(
		@NotNull(message = "Sender account ID is required")
		Long fromAccountId,

		@NotBlank(message = "Receiver account number is required")
		String toAccountNumber,

		@NotNull(message = "Amount is required")
		@DecimalMin(value = "0.01", message = "Amount must be positive")
		BigDecimal amount,

		@Size(max = 255, message = "Description must be at most 255 characters")
		String description
) {
}
