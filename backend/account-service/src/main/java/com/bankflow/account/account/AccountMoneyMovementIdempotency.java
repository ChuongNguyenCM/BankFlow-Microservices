package com.bankflow.account.account;

import com.bankflow.account.account.dto.InternalAccountResponse;
import jakarta.persistence.*;
import java.math.BigDecimal;
import java.time.Instant;

@Entity
@Table(
		name = "account_money_movement_idempotency",
		indexes = {
				@Index(name = "idx_account_money_movement_idempotency_key", columnList = "idempotency_key", unique = true)
		}
)
public class AccountMoneyMovementIdempotency {
	@Id
	@GeneratedValue(strategy = GenerationType.IDENTITY)
	private Long id;

	@Column(name = "idempotency_key", nullable = false, unique = true, length = 255)
	private String idempotencyKey;

	@Column(nullable = false, length = 20)
	private String operation;

	@Column(name = "account_id", nullable = false)
	private Long accountId;

	@Column(name = "request_hash", nullable = false, length = 64)
	private String requestHash;

	@Column(name = "owner_user_id", nullable = false)
	private Long ownerUserId;

	@Column(name = "account_number", nullable = false, length = 10)
	private String accountNumber;

	@Enumerated(EnumType.STRING)
	@Column(name = "account_type", nullable = false, length = 30)
	private AccountType accountType;

	@Column(nullable = false, precision = 19, scale = 2)
	private BigDecimal balance;

	@Column(nullable = false, length = 3)
	private String currency;

	@Enumerated(EnumType.STRING)
	@Column(nullable = false, length = 30)
	private AccountStatus status;

	@Column(name = "account_created_at", nullable = false)
	private Instant accountCreatedAt;

	@Column(name = "created_at", nullable = false, updatable = false)
	private Instant createdAt;

	protected AccountMoneyMovementIdempotency() {
	}

	private AccountMoneyMovementIdempotency(
			String idempotencyKey,
			String operation,
			Long accountId,
			String requestHash,
			InternalAccountResponse response
	) {
		this.idempotencyKey = idempotencyKey;
		this.operation = operation;
		this.accountId = accountId;
		this.requestHash = requestHash;
		this.ownerUserId = response.ownerUserId();
		this.accountNumber = response.accountNumber();
		this.accountType = response.accountType();
		this.balance = response.balance();
		this.currency = response.currency();
		this.status = response.status();
		this.accountCreatedAt = response.createdAt();
	}

	public static AccountMoneyMovementIdempotency fromResponse(
			String idempotencyKey,
			String operation,
			Long accountId,
			String requestHash,
			InternalAccountResponse response
	) {
		return new AccountMoneyMovementIdempotency(idempotencyKey, operation, accountId, requestHash, response);
	}

	@PrePersist
	void onCreate() {
		createdAt = Instant.now();
	}

	public InternalAccountResponse toResponse() {
		return new InternalAccountResponse(
				accountId,
				ownerUserId,
				accountNumber,
				accountType,
				balance,
				currency,
				status,
				accountCreatedAt
		);
	}

	public String getRequestHash() {
		return requestHash;
	}
}
