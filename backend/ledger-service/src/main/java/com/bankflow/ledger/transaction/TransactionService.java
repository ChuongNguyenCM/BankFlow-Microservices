package com.bankflow.ledger.transaction;

import com.bankflow.ledger.client.AccountClient;
import com.bankflow.ledger.client.AuditClient;
import com.bankflow.ledger.client.FraudClient;
import com.bankflow.common.exception.BadRequestException;
import com.bankflow.common.exception.ConflictException;
import com.bankflow.common.exception.NotFoundException;
import com.bankflow.ledger.common.security.CurrentUser;
import com.bankflow.ledger.transaction.dto.DepositRequest;
import com.bankflow.ledger.transaction.dto.TransactionResponse;
import com.bankflow.ledger.transaction.dto.TransferRequest;
import com.bankflow.ledger.transaction.dto.WithdrawRequest;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.time.Duration;
import java.time.Instant;
import java.util.HexFormat;

@Service
public class TransactionService {
	private static final int MONEY_SCALE = 2;
	private static final int MAX_REFERENCE_NUMBER_ATTEMPTS = 10;
	private static final int MAX_IDEMPOTENCY_KEY_LENGTH = 120;
	private static final Duration FRAUD_VELOCITY_WINDOW = Duration.ofMinutes(10);

	private final TransactionRepository transactionRepository;
	private final ReferenceNumberGenerator referenceNumberGenerator;
	private final AccountClient accountClient;
	private final FraudClient fraudClient;
	private final AuditClient auditClient;

	public TransactionService(
			TransactionRepository transactionRepository,
			ReferenceNumberGenerator referenceNumberGenerator,
			AccountClient accountClient,
			FraudClient fraudClient,
			AuditClient auditClient
	) {
		this.transactionRepository = transactionRepository;
		this.referenceNumberGenerator = referenceNumberGenerator;
		this.accountClient = accountClient;
		this.fraudClient = fraudClient;
		this.auditClient = auditClient;
	}

	@Transactional
	public TransactionResponse deposit(CurrentUser currentUser, String bearerToken, String idempotencyKey, DepositRequest request) {
		requireUser(currentUser);
		BigDecimal amount = normalizeAmount(request.amount());
		String normalizedKey = normalizeIdempotencyKey(idempotencyKey);
		String requestHash = hashRequest("deposit", request.accountId(), amount, request.description());
		Transaction existing = findIdempotentTransaction(currentUser.id(), TransactionType.DEPOSIT, normalizedKey, requestHash);
		if (existing != null) {
			return toTransactionResponse(existing);
		}

		AccountClient.AccountSnapshot account = accountClient.getAccount(request.accountId(), bearerToken);
		requireOwnedAccount(account, currentUser);
		requireActiveAccount(account);

		Transaction transaction = Transaction.pendingDeposit(
				generateUniqueReferenceNumber(),
				currentUser.id(),
				account.id(),
				account.ownerUserId(),
				account.accountNumber(),
				amount,
				account.currency(),
				request.description()
		);
		transaction.setIdempotency(normalizedKey, requestHash);
		transaction = transactionRepository.saveAndFlush(transaction);

		try {
			accountClient.credit(account.id(), amount, bearerToken, movementKey(normalizedKey, transaction, "credit"));
			transaction.markSuccess();
			recordAudit(currentUser.id(), "DEPOSIT_SUCCESS", "TRANSACTION", transaction.getId(), "Deposit completed", bearerToken);
		} catch (RuntimeException exception) {
			transaction.markFailed(shortReason(exception));
			recordAudit(currentUser.id(), "DEPOSIT_FAILED", "TRANSACTION", transaction.getId(), transaction.getFailureReason(), bearerToken);
		}
		return toTransactionResponse(transaction);
	}

	@Transactional
	public TransactionResponse withdraw(CurrentUser currentUser, String bearerToken, String idempotencyKey, WithdrawRequest request) {
		requireUser(currentUser);
		BigDecimal amount = normalizeAmount(request.amount());
		String normalizedKey = normalizeIdempotencyKey(idempotencyKey);
		String requestHash = hashRequest("withdraw", request.accountId(), amount, request.description());
		Transaction existing = findIdempotentTransaction(currentUser.id(), TransactionType.WITHDRAW, normalizedKey, requestHash);
		if (existing != null) {
			return toTransactionResponse(existing);
		}

		AccountClient.AccountSnapshot account = accountClient.getAccount(request.accountId(), bearerToken);
		requireOwnedAccount(account, currentUser);
		requireActiveAccount(account);

		Transaction transaction = Transaction.pendingWithdraw(
				generateUniqueReferenceNumber(),
				currentUser.id(),
				account.id(),
				account.ownerUserId(),
				account.accountNumber(),
				amount,
				account.currency(),
				request.description()
		);
		transaction.setIdempotency(normalizedKey, requestHash);
		transaction = transactionRepository.saveAndFlush(transaction);

		try {
			accountClient.debit(account.id(), amount, bearerToken, movementKey(normalizedKey, transaction, "debit"));
			transaction.markSuccess();
			recordAudit(currentUser.id(), "WITHDRAW_SUCCESS", "TRANSACTION", transaction.getId(), "Withdraw completed", bearerToken);
		} catch (RuntimeException exception) {
			transaction.markFailed(shortReason(exception));
			recordAudit(currentUser.id(), "WITHDRAW_FAILED", "TRANSACTION", transaction.getId(), transaction.getFailureReason(), bearerToken);
		}
		return toTransactionResponse(transaction);
	}

	@Transactional
	public TransactionResponse transfer(CurrentUser currentUser, String bearerToken, String idempotencyKey, TransferRequest request) {
		requireUser(currentUser);
		BigDecimal amount = normalizeAmount(request.amount());
		String normalizedKey = normalizeIdempotencyKey(idempotencyKey);
		String requestHash = hashRequest("transfer", request.fromAccountId(), request.toAccountNumber(), amount, request.description());
		Transaction existing = findIdempotentTransaction(currentUser.id(), TransactionType.TRANSFER, normalizedKey, requestHash);
		if (existing != null) {
			return toTransactionResponse(existing);
		}

		AccountClient.AccountSnapshot sender = accountClient.getAccount(request.fromAccountId(), bearerToken);
		AccountClient.AccountSnapshot receiver = accountClient.getAccountByNumber(request.toAccountNumber(), bearerToken);

		if (sender.id().equals(receiver.id())) {
			throw new BadRequestException("Cannot transfer to same account");
		}
		requireOwnedAccount(sender, currentUser);
		requireActiveAccount(sender);
		requireActiveAccount(receiver);
		requireMatchingCurrency(sender, receiver);

		String referenceNumber = generateUniqueReferenceNumber();
		long recentTransferCount = transactionRepository.countBySenderAccountIdAndTypeAndCreatedAtAfter(
				sender.id(),
				TransactionType.TRANSFER,
				Instant.now().minus(FRAUD_VELOCITY_WINDOW)
		);
		fraudClient.assessTransfer(new FraudClient.AssessTransferRequest(
				currentUser.id(),
				sender.id(),
				receiver.id(),
				referenceNumber,
				amount,
				sender.createdAt(),
				recentTransferCount
		), bearerToken);

		Transaction transaction = Transaction.pendingTransfer(
				referenceNumber,
				currentUser.id(),
				sender.id(),
				receiver.id(),
				sender.ownerUserId(),
				receiver.ownerUserId(),
				sender.accountNumber(),
				receiver.accountNumber(),
				amount,
				sender.currency(),
				request.description()
		);
		transaction.setIdempotency(normalizedKey, requestHash);
		transaction = transactionRepository.saveAndFlush(transaction);

		boolean debitSucceeded = false;
		try {
			accountClient.debit(sender.id(), amount, bearerToken, movementKey(normalizedKey, transaction, "sender-debit"));
			debitSucceeded = true;
			accountClient.credit(receiver.id(), amount, bearerToken, movementKey(normalizedKey, transaction, "receiver-credit"));
			transaction.markSuccess();
			recordAudit(currentUser.id(), "TRANSFER_SUCCESS", "TRANSACTION", transaction.getId(), "Transfer completed", bearerToken);
		} catch (RuntimeException exception) {
			String reason = shortReason(exception);
			if (debitSucceeded) {
				try {
					accountClient.credit(sender.id(), amount, bearerToken, movementKey(normalizedKey, transaction, "sender-compensation-credit"));
					reason = reason + "; sender debit compensation succeeded";
				} catch (RuntimeException compensationException) {
					reason = reason + "; compensation failed: " + shortReason(compensationException);
				}
			}
			transaction.markFailed(reason);
			recordAudit(currentUser.id(), "TRANSFER_FAILED", "TRANSACTION", transaction.getId(), transaction.getFailureReason(), bearerToken);
		}
		return toTransactionResponse(transaction);
	}

	@Transactional(readOnly = true)
	public Page<TransactionResponse> getMyTransactions(CurrentUser currentUser, Pageable pageable) {
		requireUser(currentUser);
		return transactionRepository.findByRelatedUserId(currentUser.id(), pageable)
				.map(this::toTransactionResponse);
	}

	@Transactional(readOnly = true)
	public TransactionResponse getTransaction(Long transactionId, CurrentUser currentUser) {
		Transaction transaction;
		if (currentUser.isAdmin()) {
			transaction = transactionRepository.findById(transactionId)
					.orElseThrow(() -> new NotFoundException("Transaction not found"));
		} else {
			requireUser(currentUser);
			transaction = transactionRepository.findByIdAndRelatedUserId(transactionId, currentUser.id())
					.orElseThrow(() -> transactionRepository.existsById(transactionId)
							? new AccessDeniedException("Forbidden")
							: new NotFoundException("Transaction not found"));
		}
		return toTransactionResponse(transaction);
	}

	@Transactional(readOnly = true)
	public Page<TransactionResponse> getAdminTransactions(Pageable pageable) {
		return transactionRepository.findAll(pageable).map(this::toTransactionResponse);
	}

	private void requireUser(CurrentUser currentUser) {
		if (!currentUser.isUser()) {
			throw new AccessDeniedException("Forbidden");
		}
	}

	private void requireOwnedAccount(AccountClient.AccountSnapshot account, CurrentUser currentUser) {
		if (!account.ownerUserId().equals(currentUser.id())) {
			throw new AccessDeniedException("Forbidden");
		}
	}

	private void requireActiveAccount(AccountClient.AccountSnapshot account) {
		if (!"ACTIVE".equals(account.status())) {
			throw new ConflictException("Account is frozen or closed");
		}
	}

	private void requireMatchingCurrency(AccountClient.AccountSnapshot sender, AccountClient.AccountSnapshot receiver) {
		if (!sender.currency().equals(receiver.currency())) {
			throw new BadRequestException("Currency mismatch");
		}
	}

	private BigDecimal normalizeAmount(BigDecimal amount) {
		if (amount == null) {
			throw new BadRequestException("Amount is required");
		}
		try {
			BigDecimal normalized = amount.setScale(MONEY_SCALE, RoundingMode.UNNECESSARY);
			if (normalized.signum() <= 0) {
				throw new BadRequestException("Amount must be positive");
			}
			return normalized;
		} catch (ArithmeticException exception) {
			throw new BadRequestException("Invalid amount");
		}
	}

	private String normalizeIdempotencyKey(String idempotencyKey) {
		if (idempotencyKey == null || idempotencyKey.isBlank()) {
			throw new BadRequestException("Idempotency-Key header is required");
		}
		String normalized = idempotencyKey.trim();
		if (normalized.length() > MAX_IDEMPOTENCY_KEY_LENGTH) {
			throw new BadRequestException("Idempotency-Key header must be at most " + MAX_IDEMPOTENCY_KEY_LENGTH + " characters");
		}
		return normalized;
	}

	private Transaction findIdempotentTransaction(
			Long actorUserId,
			TransactionType type,
			String idempotencyKey,
			String requestHash
	) {
		return transactionRepository.findByActorUserIdAndTypeAndIdempotencyKey(actorUserId, type, idempotencyKey)
				.map(transaction -> {
					if (!requestHash.equals(transaction.getIdempotencyRequestHash())) {
						throw new ConflictException("Idempotency key was already used with a different request");
					}
					return transaction;
				})
				.orElse(null);
	}

	private String hashRequest(Object... values) {
		try {
			MessageDigest digest = MessageDigest.getInstance("SHA-256");
			for (Object value : values) {
				String normalized = value instanceof BigDecimal amount
						? amount.setScale(MONEY_SCALE, RoundingMode.UNNECESSARY).toPlainString()
						: String.valueOf(value == null ? "" : value);
				digest.update(normalized.getBytes(StandardCharsets.UTF_8));
				digest.update((byte) '\n');
			}
			return HexFormat.of().formatHex(digest.digest());
		} catch (NoSuchAlgorithmException exception) {
			throw new IllegalStateException("SHA-256 is unavailable", exception);
		}
	}

	private String movementKey(String idempotencyKey, Transaction transaction, String operation) {
		return idempotencyKey + ":" + transaction.getReferenceNumber() + ":" + operation;
	}

	private String generateUniqueReferenceNumber() {
		for (int attempt = 0; attempt < MAX_REFERENCE_NUMBER_ATTEMPTS; attempt++) {
			String referenceNumber = referenceNumberGenerator.generate();
			if (!transactionRepository.existsByReferenceNumber(referenceNumber)) {
				return referenceNumber;
			}
		}
		throw new IllegalStateException("Could not generate unique transaction reference");
	}

	private void recordAudit(Long actorUserId, String action, String entityType, Long entityId, String details, String bearerToken) {
		try {
			auditClient.record(new AuditClient.AuditLogRequest(
					actorUserId,
					action,
					entityType,
					entityId == null ? null : entityId.toString(),
					details,
					null
			), bearerToken);
		} catch (RuntimeException ignored) {
			// TODO: Replace best-effort synchronous audit calls with outbox/events when the project adds async infrastructure.
		}
	}

	private String shortReason(RuntimeException exception) {
		String message = exception.getMessage();
		if (message == null || message.isBlank()) {
			message = exception.getClass().getSimpleName();
		}
		return message.length() > 500 ? message.substring(0, 500) : message;
	}

	private TransactionResponse toTransactionResponse(Transaction transaction) {
		return new TransactionResponse(
				transaction.getId(),
				transaction.getReferenceNumber(),
				transaction.getActorUserId(),
				transaction.getType(),
				transaction.getAmount().setScale(MONEY_SCALE, RoundingMode.UNNECESSARY).toPlainString(),
				transaction.getCurrency(),
				transaction.getStatus(),
				transaction.getDescription(),
				transaction.getFailureReason(),
				transaction.getSenderAccountId(),
				transaction.getReceiverAccountId(),
				transaction.getSenderAccountNumberSnapshot(),
				transaction.getReceiverAccountNumberSnapshot(),
				transaction.getCreatedAt(),
				transaction.getCompletedAt()
		);
	}
}
