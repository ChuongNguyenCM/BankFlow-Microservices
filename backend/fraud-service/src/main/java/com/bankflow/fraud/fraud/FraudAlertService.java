package com.bankflow.fraud.fraud;

import com.bankflow.common.exception.BadRequestException;
import com.bankflow.common.exception.NotFoundException;
import com.bankflow.fraud.common.security.CurrentUser;
import com.bankflow.fraud.fraud.dto.FraudAlertResponse;
import com.bankflow.fraud.fraud.dto.ReviewFraudAlertRequest;
import com.bankflow.fraud.fraud.dto.ReviewFraudAlertResponse;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class FraudAlertService {
	private final FraudAlertRepository fraudAlertRepository;

	public FraudAlertService(FraudAlertRepository fraudAlertRepository) {
		this.fraudAlertRepository = fraudAlertRepository;
	}

	@Transactional(readOnly = true)
	public Page<FraudAlertResponse> getFraudAlerts(Pageable pageable) {
		return fraudAlertRepository.findAll(pageable).map(this::toFraudAlertResponse);
	}

	@Transactional
	public ReviewFraudAlertResponse reviewAlert(
			Long fraudAlertId,
			CurrentUser currentUser,
			ReviewFraudAlertRequest request
	) {
		requireAdmin(currentUser);
		if (request.status() == FraudAlertStatus.OPEN) {
			throw new BadRequestException("Review status cannot be OPEN");
		}

		FraudAlert alert = fraudAlertRepository.findById(fraudAlertId)
				.orElseThrow(() -> new NotFoundException("Fraud alert not found"));
		alert.review(request.status(), currentUser.id());
		return new ReviewFraudAlertResponse(alert.getId(), alert.getStatus(), alert.getReviewedAt());
	}

	private void requireAdmin(CurrentUser currentUser) {
		if (!currentUser.isAdmin()) {
			throw new AccessDeniedException("Forbidden");
		}
	}

	private FraudAlertResponse toFraudAlertResponse(FraudAlert alert) {
		return new FraudAlertResponse(
				alert.getId(),
				alert.getReferenceNumber(),
				alert.getActorUserId(),
				alert.getSenderAccountId(),
				alert.getReceiverAccountId(),
				alert.getAmount(),
				alert.getRiskLevel(),
				alert.getReason(),
				alert.getStatus(),
				alert.getReviewedByAdminId(),
				alert.getCreatedAt()
		);
	}
}
