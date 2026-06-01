package com.bankflow.gateway;

import org.springframework.boot.context.properties.ConfigurationProperties;

import java.time.Duration;

@ConfigurationProperties(prefix = "bankflow.gateway")
public record GatewayRoutesProperties(
		Routes routes,
		RateLimit rateLimit
) {
	public record Routes(
			String identityUrl,
			String accountUrl,
			String ledgerUrl,
			String fraudUrl,
			String auditUrl
	) {
	}

	public record RateLimit(
			long capacity,
			Duration period,
			int tokens,
			long cacheSize,
			Duration cacheTtl
	) {
	}
}
