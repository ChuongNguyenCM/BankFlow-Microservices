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
public class FraudClient {
	private static final String INTERNAL_TOKEN_HEADER = "X-Internal-Token";

	private final RestClient restClient;
	private final String internalToken;

	public FraudClient(
			RestClient.Builder restClientBuilder,
			@Value("${bankflow.services.fraud-url}") String fraudServiceUrl,
			@Value("${bankflow.internal.service-token}") String internalToken
	) {
		this.restClient = restClientBuilder.baseUrl(fraudServiceUrl).build();
		this.internalToken = internalToken;
	}

	@CircuitBreaker(name = "fraud-service")
	@Retry(name = "fraud-service")
	@RateLimiter(name = "fraud-service")
	public AssessTransferResponse assessTransfer(AssessTransferRequest request, String bearerToken) {
		try {
			ApiResponse<AssessTransferResponse> response = restClient.post()
					.uri("/internal/fraud/assess-transfer")
					.header(HttpHeaders.AUTHORIZATION, bearer(bearerToken))
					.header(INTERNAL_TOKEN_HEADER, internalToken)
					.body(request)
					.retrieve()
					.body(new ParameterizedTypeReference<ApiResponse<AssessTransferResponse>>() {
					});
			if (response == null || response.data() == null) {
				throw new IllegalStateException("fraud-service assessment failed");
			}
			return response.data();
		} catch (RestClientResponseException exception) {
			String body = exception.getResponseBodyAsString();
			throw new IllegalStateException("fraud-service assessment failed: " + exception.getStatusCode() + (body.isBlank() ? "" : " " + body), exception);
		}
	}

	private String bearer(String token) {
		return "Bearer " + token;
	}

	public record AssessTransferRequest(
			Long actorUserId,
			Long senderAccountId,
			Long receiverAccountId,
			String referenceNumber,
			BigDecimal amount,
			Instant senderAccountCreatedAt,
			long recentTransferCount
	) {
	}

	public record AssessTransferResponse(
			boolean suspicious,
			String riskLevel,
			String reason,
			Long fraudAlertId
	) {
	}
}
