package com.bankflow.fraud.common.security;

import com.bankflow.common.exception.UnauthorizedException;
import org.springframework.security.oauth2.jwt.Jwt;

public record CurrentUser(Long id, String email, String role) {
	public static CurrentUser from(Jwt jwt) {
		return new CurrentUser(parseUserId(jwt.getSubject()), jwt.getClaimAsString("email"), jwt.getClaimAsString("role"));
	}

	public boolean isAdmin() {
		return "ADMIN".equals(role);
	}

	private static Long parseUserId(String subject) {
		try {
			return Long.valueOf(subject);
		} catch (NumberFormatException exception) {
			throw new UnauthorizedException("Unauthorized");
		}
	}
}
