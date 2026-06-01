package com.bankflow.account.account;

import com.bankflow.account.account.dto.AccountResponse;
import com.bankflow.account.account.dto.AccountStatusResponse;
import com.bankflow.account.account.dto.CreateAccountRequest;
import com.bankflow.common.exception.BadRequestException;
import com.bankflow.common.exception.ConflictException;
import com.bankflow.common.exception.NotFoundException;
import com.bankflow.account.common.security.CurrentUser;
import com.bankflow.account.account.dto.InternalAccountResponse;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.util.HexFormat;
import java.util.List;
import java.util.Locale;

@Service
public class AccountService {
	private static final BigDecimal ZERO_BALANCE = BigDecimal.ZERO.setScale(2, RoundingMode.UNNECESSARY);
	private static final String MVP_CURRENCY = "USD";
	private static final int MAX_ACCOUNT_NUMBER_ATTEMPTS = 10;
	private static final int MAX_IDEMPOTENCY_KEY_LENGTH = 255;

	private final AccountRepository accountRepository;
	private final AccountNumberGenerator accountNumberGenerator;
	private final AccountMoneyMovementIdempotencyRepository idempotencyRepository;

	public AccountService(
			AccountRepository accountRepository,
			AccountNumberGenerator accountNumberGenerator,
			AccountMoneyMovementIdempotencyRepository idempotencyRepository
	) {
		this.accountRepository = accountRepository;
		this.accountNumberGenerator = accountNumberGenerator;
		this.idempotencyRepository = idempotencyRepository;
	}

	@Transactional
	public AccountResponse createAccount(CurrentUser currentUser, CreateAccountRequest request) {
		requireUser(currentUser);
		String currency = normalizeCurrency(request.currency());
		if (!MVP_CURRENCY.equals(currency)) {
			throw new BadRequestException("Currency must be USD");
		}

		Account account = new Account(
				currentUser.id(),
				generateUniqueAccountNumber(),
				request.accountType(),
				ZERO_BALANCE,
				currency
		);
		Account saved = accountRepository.save(account);
		return toAccountResponse(saved);
	}

	@Transactional(readOnly = true)
	public List<AccountResponse> getMyAccounts(CurrentUser currentUser) {
		requireUser(currentUser);
		return accountRepository.findByOwnerUserIdOrderByCreatedAtDesc(currentUser.id())
				.stream()
				.map(this::toAccountResponse)
				.toList();
	}

	@Transactional(readOnly = true)
	public List<AccountResponse> getAdminAccounts(CurrentUser currentUser) {
		requireAdmin(currentUser);
		return accountRepository.findAllByOrderByCreatedAtDesc()
				.stream()
				.map(this::toAccountResponse)
				.toList();
	}

	@Transactional(readOnly = true)
	public AccountResponse getAccount(Long accountId, CurrentUser currentUser) {
		Account account = findAccount(accountId);
		if (!currentUser.isAdmin() && !account.isOwnedBy(currentUser.id())) {
			throw new AccessDeniedException("Forbidden");
		}
		return toAccountResponse(account);
	}

	@Transactional
	public AccountStatusResponse freezeAccount(Long accountId, CurrentUser currentUser) {
		requireAdmin(currentUser);
		Account account = findAccount(accountId);
		rejectClosedAccount(account);
		account.freeze();
		return new AccountStatusResponse(account.getId(), account.getStatus());
	}

	@Transactional
	public AccountStatusResponse unfreezeAccount(Long accountId, CurrentUser currentUser) {
		requireAdmin(currentUser);
		Account account = findAccount(accountId);
		rejectClosedAccount(account);
		account.unfreeze();
		return new AccountStatusResponse(account.getId(), account.getStatus());
	}

	@Transactional(readOnly = true)
	public InternalAccountResponse getInternalAccount(Long accountId) {
		return toInternalAccountResponse(findAccount(accountId));
	}

	@Transactional(readOnly = true)
	public InternalAccountResponse getInternalAccountByNumber(String accountNumber) {
		return toInternalAccountResponse(accountRepository.findByAccountNumber(accountNumber)
				.orElseThrow(() -> new NotFoundException("Account not found")));
	}

	@Transactional
	public InternalAccountResponse debit(Long accountId, BigDecimal amount, String idempotencyKey) {
		BigDecimal normalized = normalizeAmount(amount);
		String normalizedKey = normalizeIdempotencyKey(idempotencyKey);
		String requestHash = hashRequest("debit", accountId, normalized);
		InternalAccountResponse existing = findIdempotentMovement(normalizedKey, requestHash);
		if (existing != null) {
			return existing;
		}

		Account account = accountRepository.findByIdForUpdate(accountId)
				.orElseThrow(() -> new NotFoundException("Account not found"));
		requireActiveAccount(account);
		if (account.getBalance().compareTo(normalized) < 0) {
			throw new BadRequestException("Insufficient balance");
		}
		account.debit(normalized);
		InternalAccountResponse response = toInternalAccountResponse(account);
		idempotencyRepository.saveAndFlush(AccountMoneyMovementIdempotency.fromResponse(
				normalizedKey,
				"debit",
				accountId,
				requestHash,
				response
		));
		return response;
	}

	@Transactional
	public InternalAccountResponse credit(Long accountId, BigDecimal amount, String idempotencyKey) {
		BigDecimal normalized = normalizeAmount(amount);
		String normalizedKey = normalizeIdempotencyKey(idempotencyKey);
		String requestHash = hashRequest("credit", accountId, normalized);
		InternalAccountResponse existing = findIdempotentMovement(normalizedKey, requestHash);
		if (existing != null) {
			return existing;
		}

		Account account = accountRepository.findByIdForUpdate(accountId)
				.orElseThrow(() -> new NotFoundException("Account not found"));
		requireActiveAccount(account);
		account.credit(normalized);
		InternalAccountResponse response = toInternalAccountResponse(account);
		idempotencyRepository.saveAndFlush(AccountMoneyMovementIdempotency.fromResponse(
				normalizedKey,
				"credit",
				accountId,
				requestHash,
				response
		));
		return response;
	}

	private Account findAccount(Long accountId) {
		return accountRepository.findById(accountId)
				.orElseThrow(() -> new NotFoundException("Account not found"));
	}

	private void rejectClosedAccount(Account account) {
		if (account.getStatus() == AccountStatus.CLOSED) {
			throw new ConflictException("Closed account cannot be changed");
		}
	}

	private void requireActiveAccount(Account account) {
		if (account.getStatus() != AccountStatus.ACTIVE) {
			throw new ConflictException("Account is frozen or closed");
		}
	}

	private void requireUser(CurrentUser currentUser) {
		if (!currentUser.isUser()) {
			throw new AccessDeniedException("Forbidden");
		}
	}

	private void requireAdmin(CurrentUser currentUser) {
		if (!currentUser.isAdmin()) {
			throw new AccessDeniedException("Forbidden");
		}
	}

	private String normalizeCurrency(String currency) {
		if (currency == null) {
			throw new BadRequestException("Currency is required");
		}
		return currency.trim().toUpperCase(Locale.ROOT);
	}

	private BigDecimal normalizeAmount(BigDecimal amount) {
		if (amount == null) {
			throw new BadRequestException("Amount is required");
		}
		try {
			BigDecimal normalized = amount.setScale(2, RoundingMode.UNNECESSARY);
			if (normalized.signum() <= 0) {
				throw new BadRequestException("Amount must be positive");
			}
			return normalized;
		} catch (ArithmeticException exception) {
			throw new BadRequestException("Amount must have at most two decimal places");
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

	private InternalAccountResponse findIdempotentMovement(String idempotencyKey, String requestHash) {
		return idempotencyRepository.findByIdempotencyKey(idempotencyKey)
				.map(record -> {
					if (!requestHash.equals(record.getRequestHash())) {
						throw new ConflictException("Idempotency key was already used with a different request");
					}
					return record.toResponse();
				})
				.orElse(null);
	}

	private String hashRequest(Object... values) {
		try {
			MessageDigest digest = MessageDigest.getInstance("SHA-256");
			for (Object value : values) {
				String normalized = value instanceof BigDecimal amount
						? amount.setScale(2, RoundingMode.UNNECESSARY).toPlainString()
						: String.valueOf(value == null ? "" : value);
				digest.update(normalized.getBytes(StandardCharsets.UTF_8));
				digest.update((byte) '\n');
			}
			return HexFormat.of().formatHex(digest.digest());
		} catch (NoSuchAlgorithmException exception) {
			throw new IllegalStateException("SHA-256 is unavailable", exception);
		}
	}

	private String generateUniqueAccountNumber() {
		for (int attempt = 0; attempt < MAX_ACCOUNT_NUMBER_ATTEMPTS; attempt++) {
			String accountNumber = accountNumberGenerator.generate();
			if (!accountRepository.existsByAccountNumber(accountNumber)) {
				return accountNumber;
			}
		}
		throw new IllegalStateException("Could not generate unique account number");
	}

	private AccountResponse toAccountResponse(Account account) {
		return new AccountResponse(
				account.getId(),
				account.getOwnerUserId(),
				account.getAccountNumber(),
				account.getAccountType(),
				account.getBalance().setScale(2, RoundingMode.UNNECESSARY).toPlainString(),
				account.getCurrency(),
				account.getStatus(),
				account.getCreatedAt()
		);
	}

	private InternalAccountResponse toInternalAccountResponse(Account account) {
		return new InternalAccountResponse(
				account.getId(),
				account.getOwnerUserId(),
				account.getAccountNumber(),
				account.getAccountType(),
				account.getBalance().setScale(2, RoundingMode.UNNECESSARY),
				account.getCurrency(),
				account.getStatus(),
				account.getCreatedAt()
		);
	}
}
