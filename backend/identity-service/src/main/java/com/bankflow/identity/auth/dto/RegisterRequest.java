package com.bankflow.identity.auth.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public record RegisterRequest(
		@NotBlank(message = "Email is required")
		@Email(message = "Email must be valid")
		String email,

		@NotBlank(message = "Password is required")
		@Size(min = 8, max = 72, message = "Password must be between 8 and 72 characters")
		@Pattern(
				regexp = "^(?=.*[A-Z])(?=.*[a-z])(?=.*\\d).+$",
				message = "Password must include uppercase, lowercase, and number"
		)
		String password,

		@NotBlank(message = "Full name is required")
		@Size(max = 120, message = "Full name must be at most 120 characters")
		String fullName,

		@Size(max = 30, message = "Phone number must be at most 30 characters")
		String phoneNumber
) {
}
