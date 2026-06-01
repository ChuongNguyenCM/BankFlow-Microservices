package com.bankflow.account.account;

import jakarta.persistence.*;
import java.math.BigDecimal;
import java.time.Instant;

@Entity
@Table(
		name = "accounts",
		indexes = {
				@Index(name = "idx_accounts_owner_user_id", columnList = "owner_user_id"),
				@Index(name = "idx_accounts_account_number", columnList = "account_number")
		}
)
public class Account {

	@Id
	@GeneratedValue(strategy = GenerationType.IDENTITY)
	private Long id;

	@Column(name = "owner_user_id", nullable = false)
	private Long ownerUserId;

	@Column(name = "account_number", nullable = false, unique = true, length = 10)
	private String accountNumber;

	@Enumerated(EnumType.STRING)
	@Column(name = "account_type", nullable = false, length = 30)
	private AccountType accountType;

	@Column(nullable = false, precision = 19, scale = 2)
	private BigDecimal balance = BigDecimal.ZERO;

	@Column(nullable = false, length = 3)
	private String currency;

	@Enumerated(EnumType.STRING)
	@Column(nullable = false, length = 30)
	private AccountStatus status = AccountStatus.ACTIVE;

	@Version
	private Long version;

	@Column(name = "created_at", nullable = false, updatable = false)
	private Instant createdAt;

	@Column(name = "updated_at", nullable = false)
	private Instant updatedAt;

	protected Account() {
	}

	public Account(Long ownerUserId, String accountNumber, AccountType accountType, BigDecimal openingBalance, String currency) {
		this.ownerUserId = ownerUserId;
		this.accountNumber = accountNumber;
		this.accountType = accountType;
		this.balance = openingBalance;
		this.currency = currency;
		this.status = AccountStatus.ACTIVE;
	}

	@PrePersist
	void onCreate() {
		Instant now = Instant.now();
		this.createdAt = now;
		this.updatedAt = now;
	}

	@PreUpdate
	void onUpdate() {
		this.updatedAt = Instant.now();
	}

	public boolean isOwnedBy(Long userId) {
		return ownerUserId != null && ownerUserId.equals(userId);
	}

	public void requireActive() {
		if (status != AccountStatus.ACTIVE) {
			throw new IllegalStateException("Account is not active");
		}
	}

	public void debit(BigDecimal amount) {
		requireActive();

		if (amount == null || amount.signum() <= 0) {
			throw new IllegalArgumentException("Amount must be positive");
		}

		if (balance.compareTo(amount) < 0) {
			throw new IllegalStateException("Insufficient funds");
		}

		this.balance = this.balance.subtract(amount);
	}

	public void credit(BigDecimal amount) {
		requireActive();

		if (amount == null || amount.signum() <= 0) {
			throw new IllegalArgumentException("Amount must be positive");
		}

		this.balance = this.balance.add(amount);
	}

	public void freeze() {
		if (status == AccountStatus.CLOSED) {
			throw new IllegalStateException("Closed account cannot be frozen");
		}
		this.status = AccountStatus.FROZEN;
	}

	public void unfreeze() {
		if (status == AccountStatus.CLOSED) {
			throw new IllegalStateException("Closed account cannot be unfrozen");
		}
		this.status = AccountStatus.ACTIVE;
	}

	public Long getId() {
		return id;
	}

	public Long getOwnerUserId() {
		return ownerUserId;
	}

	public String getAccountNumber() {
		return accountNumber;
	}

	public AccountType getAccountType() {
		return accountType;
	}

	public BigDecimal getBalance() {
		return balance;
	}

	public String getCurrency() {
		return currency;
	}

	public AccountStatus getStatus() {
		return status;
	}

	public Instant getCreatedAt() {
		return createdAt;
	}

	public Instant getUpdatedAt() {
		return updatedAt;
	}
}
