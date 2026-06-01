package com.bankflow.fraud.fraud.dto;

import com.bankflow.fraud.fraud.FraudAlertStatus;
import java.time.Instant;

public record ReviewFraudAlertResponse(
		Long id,
		FraudAlertStatus status,
		Instant reviewedAt
) {
}
