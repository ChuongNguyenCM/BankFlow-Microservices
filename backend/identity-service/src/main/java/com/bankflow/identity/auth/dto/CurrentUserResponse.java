package com.bankflow.identity.auth.dto;

import com.bankflow.identity.user.Role;
import com.bankflow.identity.user.UserStatus;

public record CurrentUserResponse(
		Long id,
		String email,
		String fullName,
		String phoneNumber,
		Role role,
		UserStatus status
) {
}
