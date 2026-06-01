package com.bankflow.ledger.transaction;

import jakarta.persistence.*;
import java.math.BigDecimal;
import java.time.Instant;

@Entity
@Table(
		name = "transactions",
		indexes = {
				@Index(name = "idx_transactions_actor_user_id", columnList = "actor_user_id"),
				@Index(name = "idx_transactions_sender_account_id", columnList = "sender_account_id"),
				@Index(name = "idx_transactions_receiver_account_id", columnList = "receiver_account_id"),
				@Index(name = "idx_transactions_reference_number", columnList = "reference_number"),
				@Index(name = "idx_transactions_idempotency_key", columnList = "actor_user_id,type,idempotency_key", unique = true)
		}
)
public class Transaction {
	@Id
	@GeneratedValue(strategy = GenerationType.IDENTITY)
	private Long id;

	@Column(nullable = false, unique = true, name = "reference_number", length = 40)
	private String referenceNumber;

	@Column(name = "actor_user_id", nullable = false)
	private Long actorUserId;

	@Column(name = "sender_account_id")
	private Long senderAccountId;

	@Column(name = "receiver_account_id")
	private Long receiverAccountId;

	@Column(name = "sender_owner_user_id_snapshot")
	private Long senderOwnerUserIdSnapshot;

	@Column(name = "receiver_owner_user_id_snapshot")
	private Long receiverOwnerUserIdSnapshot;

	@Column(name = "sender_account_number_snapshot", length = 40)
	private String senderAccountNumberSnapshot;

	@Column(name = "receiver_account_number_snapshot", length = 40)
	private String receiverAccountNumberSnapshot;

	@Enumerated(EnumType.STRING)
	@Column(nullable = false, length = 30)
	private TransactionType type;

	@Column(nullable = false, precision = 19, scale = 2)
	private BigDecimal amount;

	@Column(nullable = false, length = 3)
	private String currency;

	@Enumerated(EnumType.STRING)
	@Column(nullable = false, length = 30)
	private TransactionStatus status;

	@Column(length = 255)
	private String description;

	@Column(name = "failure_reason", length = 500)
	private String failureReason;

	@Column(name = "idempotency_key", length = 120)
	private String idempotencyKey;

	@Column(name = "idempotency_request_hash", length = 64)
	private String idempotencyRequestHash;

	@Column(nullable = false, name = "created_at", updatable = false)
	private Instant createdAt;

	@Column(name = "completed_at")
	private Instant completedAt;

	protected Transaction() {
	}

	private Transaction(
			String referenceNumber,
			Long actorUserId,
			Long senderAccountId,
			Long receiverAccountId,
			Long senderOwnerUserIdSnapshot,
			Long receiverOwnerUserIdSnapshot,
			String senderAccountNumberSnapshot,
			String receiverAccountNumberSnapshot,
			TransactionType type,
			BigDecimal amount,
			String currency,
			String description
	) {
		this.referenceNumber = referenceNumber;
		this.actorUserId = actorUserId;
		this.senderAccountId = senderAccountId;
		this.receiverAccountId = receiverAccountId;
		this.senderOwnerUserIdSnapshot = senderOwnerUserIdSnapshot;
		this.receiverOwnerUserIdSnapshot = receiverOwnerUserIdSnapshot;
		this.senderAccountNumberSnapshot = senderAccountNumberSnapshot;
		this.receiverAccountNumberSnapshot = receiverAccountNumberSnapshot;
		this.type = type;
		this.amount = amount;
		this.currency = currency;
		this.description = description;
		this.status = TransactionStatus.PENDING;
	}

	public static Transaction pendingDeposit(
			String referenceNumber,
			Long actorUserId,
			Long accountId,
			Long ownerUserIdSnapshot,
			String accountNumberSnapshot,
			BigDecimal amount,
			String currency,
			String description
	) {
		return new Transaction(
				referenceNumber,
				actorUserId,
				null,
				accountId,
				null,
				ownerUserIdSnapshot,
				null,
				accountNumberSnapshot,
				TransactionType.DEPOSIT,
				amount,
				currency,
				description
		);
	}

	public static Transaction pendingWithdraw(
			String referenceNumber,
			Long actorUserId,
			Long accountId,
			Long ownerUserIdSnapshot,
			String accountNumberSnapshot,
			BigDecimal amount,
			String currency,
			String description
	) {
		return new Transaction(
				referenceNumber,
				actorUserId,
				accountId,
				null,
				ownerUserIdSnapshot,
				null,
				accountNumberSnapshot,
				null,
				TransactionType.WITHDRAW,
				amount,
				currency,
				description
		);
	}

	public static Transaction pendingTransfer(
			String referenceNumber,
			Long actorUserId,
			Long senderAccountId,
			Long receiverAccountId,
			Long senderOwnerUserIdSnapshot,
			Long receiverOwnerUserIdSnapshot,
			String senderAccountNumberSnapshot,
			String receiverAccountNumberSnapshot,
			BigDecimal amount,
			String currency,
			String description
	) {
		return new Transaction(
				referenceNumber,
				actorUserId,
				senderAccountId,
				receiverAccountId,
				senderOwnerUserIdSnapshot,
				receiverOwnerUserIdSnapshot,
				senderAccountNumberSnapshot,
				receiverAccountNumberSnapshot,
				TransactionType.TRANSFER,
				amount,
				currency,
				description
		);
	}

	@PrePersist
	void onCreate() {
		createdAt = Instant.now();
	}

	public void markSuccess() {
		status = TransactionStatus.SUCCESS;
		failureReason = null;
		completedAt = Instant.now();
	}

	public void markFailed(String reason) {
		status = TransactionStatus.FAILED;
		failureReason = reason;
		completedAt = Instant.now();
	}

	public void setIdempotency(String idempotencyKey, String requestHash) {
		this.idempotencyKey = idempotencyKey;
		this.idempotencyRequestHash = requestHash;
	}

	public Long getId() {
		return id;
	}

	public String getReferenceNumber() {
		return referenceNumber;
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

	public Long getSenderOwnerUserIdSnapshot() {
		return senderOwnerUserIdSnapshot;
	}

	public Long getReceiverOwnerUserIdSnapshot() {
		return receiverOwnerUserIdSnapshot;
	}

	public String getSenderAccountNumberSnapshot() {
		return senderAccountNumberSnapshot;
	}

	public String getReceiverAccountNumberSnapshot() {
		return receiverAccountNumberSnapshot;
	}

	public TransactionType getType() {
		return type;
	}

	public BigDecimal getAmount() {
		return amount;
	}

	public String getCurrency() {
		return currency;
	}

	public TransactionStatus getStatus() {
		return status;
	}

	public String getDescription() {
		return description;
	}

	public String getFailureReason() {
		return failureReason;
	}

	public String getIdempotencyKey() {
		return idempotencyKey;
	}

	public String getIdempotencyRequestHash() {
		return idempotencyRequestHash;
	}

	public Instant getCreatedAt() {
		return createdAt;
	}

	public Instant getCompletedAt() {
		return completedAt;
	}
}
