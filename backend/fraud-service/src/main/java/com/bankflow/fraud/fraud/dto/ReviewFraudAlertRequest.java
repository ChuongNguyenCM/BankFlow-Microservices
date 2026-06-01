package com.bankflow.fraud.fraud.dto;

import com.bankflow.fraud.fraud.FraudAlertStatus;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public record ReviewFraudAlertRequest(
		@NotNull(message = "Status is required")
		FraudAlertStatus status,

		@Size(max = 500, message = "Review note must be at most 500 characters")
		String reviewNote
) {
}
