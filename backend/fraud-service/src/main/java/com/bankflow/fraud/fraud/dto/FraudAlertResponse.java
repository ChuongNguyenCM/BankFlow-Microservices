package com.bankflow.fraud.fraud.dto;

import com.bankflow.fraud.fraud.FraudAlertStatus;
import com.bankflow.fraud.fraud.RiskLevel;
import java.math.BigDecimal;
import java.time.Instant;

public record FraudAlertResponse(
		Long id,
		String referenceNumber,
		Long actorUserId,
		Long senderAccountId,
		Long receiverAccountId,
		BigDecimal amount,
		RiskLevel riskLevel,
		String reason,
		FraudAlertStatus status,
		Long reviewedByAdminId,
		Instant createdAt
) {
}
