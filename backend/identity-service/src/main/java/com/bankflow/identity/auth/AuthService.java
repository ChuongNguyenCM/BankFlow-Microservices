package com.bankflow.identity.auth;

import com.bankflow.identity.auth.dto.*;
import com.bankflow.common.exception.ConflictException;
import com.bankflow.common.exception.UnauthorizedException;
import com.bankflow.identity.common.security.CurrentUser;
import com.bankflow.identity.common.security.JwtService;
import com.bankflow.identity.user.Role;
import com.bankflow.identity.user.User;
import com.bankflow.identity.user.UserRepository;
import com.bankflow.identity.user.UserStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Locale;
import java.util.Optional;

@Service
public class AuthService {
	private static final String INVALID_CREDENTIALS_MESSAGE = "Invalid email or password";

	private final UserRepository userRepository;
	private final PasswordEncoder passwordEncoder;
	private final JwtService jwtService;

	public AuthService(
			UserRepository userRepository,
			PasswordEncoder passwordEncoder,
			JwtService jwtService
	) {
		this.userRepository = userRepository;
		this.passwordEncoder = passwordEncoder;
		this.jwtService = jwtService;
	}

	@Transactional
	public RegisterResponse register(RegisterRequest request) {
		String email = normalizeEmail(request.email());
		if (userRepository.existsByEmail(email)) {
			throw new ConflictException("Email already exists");
		}

		User user = new User(
				email,
				passwordEncoder.encode(request.password()),
				request.fullName().trim(),
				normalizeNullable(request.phoneNumber()),
				Role.USER,
				UserStatus.ACTIVE
			);
		User saved = userRepository.save(user);
		return toRegisterResponse(saved);
	}

	@Transactional
	public AuthResponse login(LoginRequest request) {
		String email = normalizeEmail(request.email());
		Optional<User> candidate = userRepository.findByEmail(email);
		if (candidate.isEmpty()
				|| !passwordEncoder.matches(request.password(), candidate.get().getPasswordHash())
				|| !candidate.get().isActive()) {
			throw new UnauthorizedException(INVALID_CREDENTIALS_MESSAGE);
		}

		User user = candidate.get();
		JwtService.GeneratedToken token = jwtService.generateToken(user);
		return new AuthResponse(token.token(), "Bearer", token.expiresAt(), toUserSummary(user));
	}

	@Transactional(readOnly = true)
	public CurrentUserResponse currentUser(CurrentUser currentUser) {
		User user = userRepository.findById(currentUser.id())
				.filter(User::isActive)
				.orElseThrow(() -> new UnauthorizedException("Unauthorized"));
		return toCurrentUserResponse(user);
	}

	private String normalizeEmail(String email) {
		return email.trim().toLowerCase(Locale.ROOT);
	}

	private String normalizeNullable(String value) {
		if (value == null || value.isBlank()) {
			return null;
		}
		return value.trim();
	}

	private RegisterResponse toRegisterResponse(User user) {
		return new RegisterResponse(user.getId(), user.getEmail(), user.getFullName(), user.getRole(), user.getStatus());
	}

	private UserSummaryResponse toUserSummary(User user) {
		return new UserSummaryResponse(user.getId(), user.getEmail(), user.getFullName(), user.getRole());
	}

	private CurrentUserResponse toCurrentUserResponse(User user) {
		return new CurrentUserResponse(
				user.getId(),
				user.getEmail(),
				user.getFullName(),
				user.getPhoneNumber(),
				user.getRole(),
				user.getStatus()
		);
	}
}
