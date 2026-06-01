package com.bankflow.identity.auth.dto;

import com.bankflow.identity.user.Role;
import com.bankflow.identity.user.UserStatus;

public record RegisterResponse(
		Long id,
		String email,
		String fullName,
		Role role,
		UserStatus status
) {
}
