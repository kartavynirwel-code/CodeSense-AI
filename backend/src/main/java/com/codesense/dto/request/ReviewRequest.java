package com.codesense.dto.request;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import lombok.Data;

@Data
public class ReviewRequest {

    @NotBlank(message = "PR URL is required")
    @Pattern(
        regexp = "https://github\\.com/[\\w.-]+/[\\w.-]+/pull/\\d+",
        message = "Must be a valid GitHub PR URL (e.g. https://github.com/owner/repo/pull/123)"
    )
    private String prUrl;
}
