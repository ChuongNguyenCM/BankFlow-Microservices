package com.bankflow.fraud.fraud;

import com.bankflow.common.response.ApiResponse;
import com.bankflow.fraud.common.security.InternalAuth;
import com.bankflow.fraud.fraud.dto.AssessTransferRequest;
import com.bankflow.fraud.fraud.dto.AssessTransferResponse;
import jakarta.validation.Valid;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/internal/fraud")
public class InternalFraudController {
	private static final String INTERNAL_TOKEN_HEADER = "X-Internal-Token";

	private final FraudDetectionService fraudDetectionService;
	private final InternalAuth internalAuth;

	public InternalFraudController(FraudDetectionService fraudDetectionService, InternalAuth internalAuth) {
		this.fraudDetectionService = fraudDetectionService;
		this.internalAuth = internalAuth;
	}

	@PostMapping("/assess-transfer")
	public ApiResponse<AssessTransferResponse> assessTransfer(
			@RequestHeader(INTERNAL_TOKEN_HEADER) String internalToken,
			@Valid @RequestBody AssessTransferRequest request
	) {
		internalAuth.require(internalToken);
		return ApiResponse.success("Fraud assessment completed", fraudDetectionService.assessTransfer(request));
	}
}
