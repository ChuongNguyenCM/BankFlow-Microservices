package com.bankflow.identity.common.security;

import com.bankflow.common.exception.UnauthorizedException;
import com.bankflow.identity.user.Role;
import org.springframework.security.oauth2.jwt.Jwt;

public record CurrentUser(
		Long id,
		String email,
		Role role
) {
	public static CurrentUser from(Jwt jwt) {
		return new CurrentUser(parseUserId(jwt.getSubject()), jwt.getClaimAsString("email"), parseRole(jwt.getClaimAsString("role")));
	}

	private static Long parseUserId(String subject) {
		try {
			return Long.valueOf(subject);
		} catch (NumberFormatException exception) {
			throw new UnauthorizedException("Unauthorized");
		}
	}

	private static Role parseRole(String role) {
		try {
			return Role.valueOf(role);
		} catch (IllegalArgumentException | NullPointerException exception) {
			throw new UnauthorizedException("Unauthorized");
		}
	}
}
