package com.bankflow.fraud.fraud;

public record FraudAssessment(
		boolean suspicious,
		RiskLevel riskLevel,
		String reason
) {
	public static FraudAssessment none() {
		return new FraudAssessment(false, null, null);
	}

	public static FraudAssessment flagged(RiskLevel riskLevel, String reason) {
		return new FraudAssessment(true, riskLevel, reason);
	}
}
