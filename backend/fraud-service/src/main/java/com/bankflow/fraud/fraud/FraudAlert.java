package com.bankflow.fraud.fraud;

import jakarta.persistence.*;
import java.math.BigDecimal;
import java.time.Instant;

@Entity
@Table(
		name = "fraud_alerts",
		indexes = {
				@Index(name = "idx_fraud_alerts_reference_number", columnList = "reference_number"),
				@Index(name = "idx_fraud_alerts_actor_user_id", columnList = "actor_user_id")
		}
)
public class FraudAlert {
	@Id
	@GeneratedValue(strategy = GenerationType.IDENTITY)
	private Long id;

	@Column(name = "actor_user_id")
	private Long actorUserId;

	@Column(name = "sender_account_id")
	private Long senderAccountId;

	@Column(name = "receiver_account_id")
	private Long receiverAccountId;

	@Column(name = "reference_number", length = 40)
	private String referenceNumber;

	@Column(nullable = false, precision = 19, scale = 2)
	private BigDecimal amount;

	@Enumerated(EnumType.STRING)
	@Column(nullable = false, name = "risk_level", length = 30)
	private RiskLevel riskLevel;

	@Column(nullable = false, length = 500)
	private String reason;

	@Enumerated(EnumType.STRING)
	@Column(nullable = false, length = 30)
	private FraudAlertStatus status;

	@Column(nullable = false, name = "created_at", updatable = false)
	private Instant createdAt;

	@Column(name = "reviewed_at")
	private Instant reviewedAt;

	@Column(name = "reviewed_by_admin_id")
	private Long reviewedByAdminId;

	protected FraudAlert() {
	}

	public FraudAlert(
			Long actorUserId,
			Long senderAccountId,
			Long receiverAccountId,
			String referenceNumber,
			BigDecimal amount,
			RiskLevel riskLevel,
			String reason
	) {
		this.actorUserId = actorUserId;
		this.senderAccountId = senderAccountId;
		this.receiverAccountId = receiverAccountId;
		this.referenceNumber = referenceNumber;
		this.amount = amount;
		this.riskLevel = riskLevel;
		this.reason = reason;
		this.status = FraudAlertStatus.OPEN;
	}

	@PrePersist
	void onCreate() {
		createdAt = Instant.now();
	}

	public void review(FraudAlertStatus status, Long reviewedByAdminId) {
		if (status == FraudAlertStatus.OPEN) {
			throw new IllegalArgumentException("Review status cannot be OPEN");
		}
		this.status = status;
		this.reviewedByAdminId = reviewedByAdminId;
		reviewedAt = Instant.now();
	}

	public Long getId() {
		return id;
	}

	public Long getActorUserId() {
		return actorUserId;
	}

	public Long getSenderAccountId() {
		return senderAccountId;
	}

	public Long getReceiverAccountId() {
		return receiverAccountId;
	}

	public String getReferenceNumber() {
		return referenceNumber;
	}

	public BigDecimal getAmount() {
		return amount;
	}

	public RiskLevel getRiskLevel() {
		return riskLevel;
	}

	public String getReason() {
		return reason;
	}

	public FraudAlertStatus getStatus() {
		return status;
	}

	public Instant getCreatedAt() {
		return createdAt;
	}

	public Instant getReviewedAt() {
		return reviewedAt;
	}

	public Long getReviewedByAdminId() {
		return reviewedByAdminId;
	}
}
