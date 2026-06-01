package com.bankflow.fraud.fraud.dto;

import com.bankflow.fraud.fraud.RiskLevel;

public record AssessTransferResponse(
		boolean suspicious,
		RiskLevel riskLevel,
		String reason,
		Long fraudAlertId
) {
}
