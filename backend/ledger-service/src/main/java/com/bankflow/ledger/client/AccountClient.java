package com.bankflow.ledger.client;

import com.bankflow.common.response.ApiResponse;
import io.github.resilience4j.circuitbreaker.annotation.CircuitBreaker;
import io.github.resilience4j.ratelimiter.annotation.RateLimiter;
import io.github.resilience4j.retry.annotation.Retry;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.ParameterizedTypeReference;
import org.springframework.http.HttpHeaders;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientResponseException;

import java.math.BigDecimal;
import java.time.Instant;

@Component
public class AccountClient {
	private static final String INTERNAL_TOKEN_HEADER = "X-Internal-Token";
	private static final String IDEMPOTENCY_KEY_HEADER = "Idempotency-Key";

	private final RestClient restClient;
	private final String internalToken;

	public AccountClient(
			RestClient.Builder restClientBuilder,
			@Value("${bankflow.services.account-url}") String accountServiceUrl,
			@Value("${bankflow.internal.service-token}") String internalToken
	) {
		this.restClient = restClientBuilder.baseUrl(accountServiceUrl).build();
		this.internalToken = internalToken;
	}

	@CircuitBreaker(name = "account-service")
	@Retry(name = "account-service")
	@RateLimiter(name = "account-service")
	public AccountSnapshot getAccount(Long accountId, String bearerToken) {
		return unwrap(restClient.get()
				.uri("/internal/accounts/{accountId}", accountId)
				.header(HttpHeaders.AUTHORIZATION, bearer(bearerToken))
				.header(INTERNAL_TOKEN_HEADER, internalToken)
				.retrieve()
				.body(new ParameterizedTypeReference<ApiResponse<AccountSnapshot>>() {
				}), "account-service get account failed");
	}

	@CircuitBreaker(name = "account-service")
	@Retry(name = "account-service")
	@RateLimiter(name = "account-service")
	public AccountSnapshot getAccountByNumber(String accountNumber, String bearerToken) {
		return unwrap(restClient.get()
				.uri("/internal/accounts/by-number/{accountNumber}", accountNumber)
				.header(HttpHeaders.AUTHORIZATION, bearer(bearerToken))
				.header(INTERNAL_TOKEN_HEADER, internalToken)
				.retrieve()
				.body(new ParameterizedTypeReference<ApiResponse<AccountSnapshot>>() {
				}), "account-service get account by number failed");
	}

	@CircuitBreaker(name = "account-service")
	@Retry(name = "account-service")
	@RateLimiter(name = "account-service")
	public AccountSnapshot debit(Long accountId, BigDecimal amount, String bearerToken, String idempotencyKey) {
		return moveMoney(accountId, amount, bearerToken, "debit", idempotencyKey);
	}

	@CircuitBreaker(name = "account-service")
	@Retry(name = "account-service")
	@RateLimiter(name = "account-service")
	public AccountSnapshot credit(Long accountId, BigDecimal amount, String bearerToken, String idempotencyKey) {
		return moveMoney(accountId, amount, bearerToken, "credit", idempotencyKey);
	}

	private AccountSnapshot moveMoney(Long accountId, BigDecimal amount, String bearerToken, String operation, String idempotencyKey) {
		try {
			return unwrap(restClient.post()
					.uri("/internal/accounts/{accountId}/{operation}", accountId, operation)
					.header(HttpHeaders.AUTHORIZATION, bearer(bearerToken))
					.header(INTERNAL_TOKEN_HEADER, internalToken)
					.header(IDEMPOTENCY_KEY_HEADER, idempotencyKey)
					.body(new MoneyMovementRequest(amount))
					.retrieve()
					.body(new ParameterizedTypeReference<ApiResponse<AccountSnapshot>>() {
					}), "account-service " + operation + " failed");
		} catch (RestClientResponseException exception) {
			throw remoteFailure("account-service " + operation + " failed", exception);
		}
	}

	private AccountSnapshot unwrap(ApiResponse<AccountSnapshot> response, String failureMessage) {
		if (response == null || response.data() == null) {
			throw new IllegalStateException(failureMessage);
		}
		return response.data();
	}

	private RuntimeException remoteFailure(String message, RestClientResponseException exception) {
		String body = exception.getResponseBodyAsString();
		return new IllegalStateException(message + ": " + exception.getStatusCode() + (body.isBlank() ? "" : " " + body), exception);
	}

	private String bearer(String token) {
		return "Bearer " + token;
	}

	public record AccountSnapshot(
			Long id,
			Long ownerUserId,
			String accountNumber,
			String accountType,
			BigDecimal balance,
			String currency,
			String status,
			Instant createdAt
	) {
	}

	private record MoneyMovementRequest(BigDecimal amount) {
	}
}
