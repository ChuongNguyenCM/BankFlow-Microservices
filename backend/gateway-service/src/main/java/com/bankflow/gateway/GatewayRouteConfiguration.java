package com.bankflow.gateway;

import com.github.benmanes.caffeine.cache.Caffeine;
import io.github.bucket4j.caffeine.CaffeineProxyManager;
import io.github.bucket4j.distributed.proxy.AsyncProxyManager;
import io.github.bucket4j.distributed.remote.RemoteBucketState;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.web.servlet.function.RouterFunction;
import org.springframework.web.servlet.function.ServerRequest;
import org.springframework.web.servlet.function.ServerResponse;

import java.time.Duration;

import static org.springframework.cloud.gateway.server.mvc.filter.BeforeFilterFunctions.uri;
import static org.springframework.cloud.gateway.server.mvc.filter.Bucket4jFilterFunctions.rateLimit;
import static org.springframework.cloud.gateway.server.mvc.handler.GatewayRouterFunctions.route;
import static org.springframework.cloud.gateway.server.mvc.handler.HandlerFunctions.http;
import static org.springframework.web.servlet.function.RequestPredicates.path;

@Configuration
public class GatewayRouteConfiguration {
	private static final String UNKNOWN_CLIENT = "unknown";

	private final GatewayRoutesProperties properties;

	public GatewayRouteConfiguration(GatewayRoutesProperties properties) {
		this.properties = properties;
	}

	@Bean
	@SuppressWarnings("unchecked")
	public AsyncProxyManager<String> caffeineProxyManager() {
		Caffeine<String, RemoteBucketState> builder = (Caffeine<String, RemoteBucketState>) (Caffeine<?, ?>) Caffeine.newBuilder()
				.maximumSize(properties.rateLimit().cacheSize());
		return new CaffeineProxyManager<>(builder, properties.rateLimit().cacheTtl()).asAsync();
	}

	@Bean
	public RouterFunction<ServerResponse> identityRoutes() {
		return rateLimitedRoute("identity-service", "/api/auth/**", properties.routes().identityUrl());
	}

	@Bean
	public RouterFunction<ServerResponse> accountRoutes() {
		return rateLimitedRoute("account-service", "/api/accounts/**", properties.routes().accountUrl());
	}

	@Bean
	public RouterFunction<ServerResponse> ledgerRoutes() {
		return rateLimitedRoute("ledger-service", "/api/transactions/**", properties.routes().ledgerUrl());
	}

	@Bean
	public RouterFunction<ServerResponse> adminTransactionRoutes() {
		return rateLimitedRoute("ledger-admin-service", "/api/admin/transactions/**", properties.routes().ledgerUrl());
	}

	@Bean
	public RouterFunction<ServerResponse> fraudRoutes() {
		return rateLimitedRoute("fraud-service", "/api/admin/fraud-alerts/**", properties.routes().fraudUrl());
	}

	@Bean
	public RouterFunction<ServerResponse> auditRoutes() {
		return rateLimitedRoute("audit-service", "/api/admin/audit-logs/**", properties.routes().auditUrl());
	}

	@Bean
	public RouterFunction<ServerResponse> adminAccountRoutes() {
		return rateLimitedRoute("account-admin-service", "/api/admin/accounts/**", properties.routes().accountUrl());
	}

	private RouterFunction<ServerResponse> rateLimitedRoute(String routeId, String routePath, String serviceUrl) {
		GatewayRoutesProperties.RateLimit rateLimit = properties.rateLimit();
		return route(routeId)
				.route(path(routePath), http())
				.before(uri(serviceUrl))
				.filter(rateLimit(config -> config
						.setCapacity(rateLimit.capacity())
						.setPeriod(rateLimit.period())
						.setTokens(rateLimit.tokens())
						.setKeyResolver(this::clientKey)))
				.build();
	}

	private String clientKey(ServerRequest request) {
		String forwardedFor = request.headers().firstHeader("X-Forwarded-For");
		if (forwardedFor != null && !forwardedFor.isBlank()) {
			return forwardedFor.split(",", 2)[0].trim();
		}
		String remoteAddress = request.servletRequest().getRemoteAddr();
		return remoteAddress == null || remoteAddress.isBlank() ? UNKNOWN_CLIENT : remoteAddress;
	}
}
