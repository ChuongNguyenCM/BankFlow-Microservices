package com.bankflow.fraud.fraud;

import com.bankflow.fraud.fraud.dto.AssessTransferRequest;
import com.bankflow.fraud.fraud.dto.AssessTransferResponse;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.Duration;
import java.time.Instant;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;

@Service
public class FraudDetectionService {
	private static final BigDecimal LARGE_TRANSFER_THRESHOLD = new BigDecimal("10000.00");
	private static final BigDecimal NEW_ACCOUNT_LARGE_TRANSFER_THRESHOLD = new BigDecimal("5000.00");
	private static final Duration NEW_ACCOUNT_WINDOW = Duration.ofDays(7);
	private static final long TRANSFER_VELOCITY_PRIOR_TRANSFER_THRESHOLD = 4;

	private final FraudAlertRepository fraudAlertRepository;

	public FraudDetectionService(FraudAlertRepository fraudAlertRepository) {
		this.fraudAlertRepository = fraudAlertRepository;
	}

	@Transactional
	public AssessTransferResponse assessTransfer(AssessTransferRequest request) {
		FraudAssessment assessment = assess(request);
		Long alertId = null;
		if (assessment.suspicious() && !fraudAlertRepository.existsByReferenceNumber(request.referenceNumber())) {
			FraudAlert saved = fraudAlertRepository.save(new FraudAlert(
					request.actorUserId(),
					request.senderAccountId(),
					request.receiverAccountId(),
					request.referenceNumber(),
					request.amount(),
					assessment.riskLevel(),
					assessment.reason()
			));
			alertId = saved.getId();
		}
		return new AssessTransferResponse(assessment.suspicious(), assessment.riskLevel(), assessment.reason(), alertId);
	}

	private FraudAssessment assess(AssessTransferRequest request) {
		List<FraudAssessment> matches = new ArrayList<>();
		if (request.amount().compareTo(LARGE_TRANSFER_THRESHOLD) >= 0) {
			matches.add(FraudAssessment.flagged(RiskLevel.HIGH, "Transfer amount exceeds large transfer threshold"));
		}
		if (request.recentTransferCount() >= TRANSFER_VELOCITY_PRIOR_TRANSFER_THRESHOLD) {
			matches.add(FraudAssessment.flagged(RiskLevel.MEDIUM, "Too many transfers in a short time"));
		}
		if (isNewAccountLargeTransfer(request.senderAccountCreatedAt(), request.amount())) {
			matches.add(FraudAssessment.flagged(RiskLevel.HIGH, "Large transfer from newly created account"));
		}

		if (matches.isEmpty()) {
			return FraudAssessment.none();
		}

		RiskLevel highestRisk = matches.stream()
				.map(FraudAssessment::riskLevel)
				.max(Comparator.comparingInt(this::riskRank))
				.orElse(RiskLevel.LOW);
		String reason = String.join("; ", matches.stream()
				.map(FraudAssessment::reason)
				.toList());
		return FraudAssessment.flagged(highestRisk, reason);
	}

	private boolean isNewAccountLargeTransfer(Instant senderAccountCreatedAt, BigDecimal amount) {
		if (senderAccountCreatedAt == null || amount.compareTo(NEW_ACCOUNT_LARGE_TRANSFER_THRESHOLD) < 0) {
			return false;
		}
		return !senderAccountCreatedAt.isBefore(Instant.now().minus(NEW_ACCOUNT_WINDOW));
	}

	private int riskRank(RiskLevel riskLevel) {
		return switch (riskLevel) {
			case LOW -> 1;
			case MEDIUM -> 2;
			case HIGH -> 3;
		};
	}
}
