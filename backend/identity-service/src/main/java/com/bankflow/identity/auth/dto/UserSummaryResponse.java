package com.bankflow.identity.auth.dto;

import com.bankflow.identity.user.Role;

public record UserSummaryResponse(
		Long id,
		String email,
		String fullName,
		Role role
) {
}
