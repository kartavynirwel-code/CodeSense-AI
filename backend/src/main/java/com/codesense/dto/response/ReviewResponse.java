package com.codesense.dto.response;

import com.codesense.model.Review.ReviewStatus;
import com.codesense.model.ReviewResult;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;
import java.util.List;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class ReviewResponse {

    private Long id;
    private String prUrl;
    private String repoName;
    private Integer prNumber;
    private ReviewStatus status;
    private LocalDateTime createdAt;
    private List<ReviewResult> results;
}
