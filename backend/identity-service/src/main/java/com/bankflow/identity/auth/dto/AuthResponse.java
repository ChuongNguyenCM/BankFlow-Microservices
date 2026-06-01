package com.bankflow.identity.auth.dto;

import java.time.Instant;

public record AuthResponse(
		String accessToken,
		String tokenType,
		Instant expiresAt,
		UserSummaryResponse user
) {
}
