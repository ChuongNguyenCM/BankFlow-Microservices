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

@Component
public class AuditClient {
	private static final String INTERNAL_TOKEN_HEADER = "X-Internal-Token";

	private final RestClient restClient;
	private final String internalToken;

	public AuditClient(
			RestClient.Builder restClientBuilder,
			@Value("${bankflow.services.audit-url}") String auditServiceUrl,
			@Value("${bankflow.internal.service-token}") String internalToken
	) {
		this.restClient = restClientBuilder.baseUrl(auditServiceUrl).build();
		this.internalToken = internalToken;
	}

	@CircuitBreaker(name = "audit-service")
	@Retry(name = "audit-service")
	@RateLimiter(name = "audit-service")
	public void record(AuditLogRequest request, String bearerToken) {
		restClient.post()
				.uri("/internal/audit-logs")
				.header(HttpHeaders.AUTHORIZATION, bearer(bearerToken))
				.header(INTERNAL_TOKEN_HEADER, internalToken)
				.body(request)
				.retrieve()
				.body(new ParameterizedTypeReference<ApiResponse<AuditLogResponse>>() {
				});
	}

	private String bearer(String token) {
		return "Bearer " + token;
	}

	public record AuditLogRequest(
			Long actorUserId,
			String action,
			String entityType,
			String entityId,
			String details,
			String correlationId
	) {
	}

	private record AuditLogResponse(Long id) {
	}
}
