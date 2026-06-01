package com.bankflow.fraud.admin;

import com.bankflow.common.response.ApiResponse;
import com.bankflow.common.response.PaginatedApiResponse;
import com.bankflow.fraud.common.security.CurrentUser;
import com.bankflow.fraud.fraud.FraudAlertService;
import com.bankflow.fraud.fraud.dto.FraudAlertResponse;
import com.bankflow.fraud.fraud.dto.ReviewFraudAlertRequest;
import com.bankflow.fraud.fraud.dto.ReviewFraudAlertResponse;
import jakarta.validation.Valid;
import org.springframework.data.domain.Pageable;
import org.springframework.data.web.PageableDefault;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/admin/fraud-alerts")
public class AdminFraudAlertController {
	private final FraudAlertService fraudAlertService;

	public AdminFraudAlertController(FraudAlertService fraudAlertService) {
		this.fraudAlertService = fraudAlertService;
	}

	@GetMapping
	public PaginatedApiResponse<List<FraudAlertResponse>> getFraudAlerts(@PageableDefault(size = 20) Pageable pageable) {
		return PaginatedApiResponse.success("Fraud alerts loaded successfully", fraudAlertService.getFraudAlerts(pageable));
	}

	@PatchMapping("/{fraudAlertId}/review")
	public ApiResponse<ReviewFraudAlertResponse> reviewFraudAlert(
			@PathVariable Long fraudAlertId,
			@AuthenticationPrincipal Jwt jwt,
			@Valid @RequestBody ReviewFraudAlertRequest request
	) {
		return ApiResponse.success(
				"Fraud alert reviewed successfully",
				fraudAlertService.reviewAlert(fraudAlertId, CurrentUser.from(jwt), request)
		);
	}
}
