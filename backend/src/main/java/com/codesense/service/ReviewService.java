package com.codesense.service;

import com.codesense.dto.request.ReviewRequest;
import com.codesense.dto.response.ReviewResponse;
import com.codesense.exception.ResourceNotFoundException;
import com.codesense.exception.UnauthorizedException;
import com.codesense.model.Review;
import com.codesense.model.Review.ReviewStatus;
import com.codesense.model.ReviewResult;
import com.codesense.model.User;
import com.codesense.repository.ReviewRepository;
import com.codesense.repository.ReviewResultRepository;
import com.codesense.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Map;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Slf4j
public class ReviewService {

    private final ReviewRepository reviewRepository;
    private final ReviewResultRepository reviewResultRepository;
    private final UserRepository userRepository;
    private final GitHubService gitHubService;
    private final AIReviewService aiReviewService;
    private final NotificationService notificationService;

    private static final Pattern PR_URL_PATTERN =
            Pattern.compile("https://github\\.com/([\\w.-]+)/([\\w.-]+)/pull/(\\d+)");

    @Transactional
    public ReviewResponse submitReview(ReviewRequest request, String userEmail) {
        User user = userRepository.findByEmail(userEmail)
                .orElseThrow(() -> new ResourceNotFoundException("User not found"));

        Map<String, String> parsed = gitHubService.parsePRUrl(request.getPrUrl());
        String repoName = parsed.get("owner") + "/" + parsed.get("repo");
        int prNumber = Integer.parseInt(parsed.get("prNumber"));

        Review review = Review.builder()
                .user(user)
                .prUrl(request.getPrUrl())
                .repoName(repoName)
                .prNumber(prNumber)
                .status(ReviewStatus.PENDING)
                .build();

        Review savedReview = reviewRepository.save(review);
        log.info("Review created with id {} for PR: {}", savedReview.getId(), request.getPrUrl());

        processReviewAsync(savedReview.getId(), user);

        return mapToResponse(savedReview, List.of());
    }

    @Async
    public void processReviewAsync(Long reviewId, User user) {
        Review review = reviewRepository.findById(reviewId)
                .orElseThrow(() -> new ResourceNotFoundException("Review not found: " + reviewId));

        try {
            review.setStatus(ReviewStatus.PROCESSING);
            reviewRepository.save(review);

            String diff = gitHubService.getPRDiff(review.getPrUrl());
            List<ReviewResult> results = aiReviewService.reviewCode(diff);

            for (ReviewResult result : results) {
                result.setReview(review);
            }
            reviewResultRepository.saveAll(results);

            review.setStatus(ReviewStatus.COMPLETED);
            reviewRepository.save(review);

            String message = String.format(
                "✅ Review completed for PR #%d in %s. Found %d issue(s).",
                review.getPrNumber(), review.getRepoName(), results.size()
            );
            notificationService.createNotification(user, message);

            log.info("Review {} completed with {} results", reviewId, results.size());
        } catch (Exception e) {
            log.error("Review processing failed for id {}: {}", reviewId, e.getMessage());
            review.setStatus(ReviewStatus.FAILED);
            reviewRepository.save(review);

            notificationService.createNotification(user,
                "❌ Review failed for PR " + review.getPrUrl() + ": " + e.getMessage());
        }
    }

    @Transactional(readOnly = true)
    public List<ReviewResponse> getAllReviews(String userEmail) {
        User user = userRepository.findByEmail(userEmail)
                .orElseThrow(() -> new ResourceNotFoundException("User not found"));

        return reviewRepository.findByUserIdOrderByCreatedAtDesc(user.getId())
                .stream()
                .map(review -> {
                    List<ReviewResult> results = reviewResultRepository.findByReviewId(review.getId());
                    return mapToResponse(review, results);
                })
                .collect(Collectors.toList());
    }

    @Transactional(readOnly = true)
    public ReviewResponse getReviewById(Long id, String userEmail) {
        User user = userRepository.findByEmail(userEmail)
                .orElseThrow(() -> new ResourceNotFoundException("User not found"));

        Review review = reviewRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Review not found with id: " + id));

        if (!review.getUser().getId().equals(user.getId())) {
            throw new UnauthorizedException("Access denied to review: " + id);
        }

        List<ReviewResult> results = reviewResultRepository.findByReviewId(id);
        return mapToResponse(review, results);
    }

    @Transactional
    public void deleteReview(Long id, String userEmail) {
        User user = userRepository.findByEmail(userEmail)
                .orElseThrow(() -> new ResourceNotFoundException("User not found"));

        Review review = reviewRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Review not found with id: " + id));

        if (!review.getUser().getId().equals(user.getId())) {
            throw new UnauthorizedException("Access denied to review: " + id);
        }

        reviewResultRepository.deleteAll(reviewResultRepository.findByReviewId(id));
        reviewRepository.delete(review);
        log.info("Review {} deleted by user {}", id, userEmail);
    }

    private ReviewResponse mapToResponse(Review review, List<ReviewResult> results) {
        return ReviewResponse.builder()
                .id(review.getId())
                .prUrl(review.getPrUrl())
                .repoName(review.getRepoName())
                .prNumber(review.getPrNumber())
                .status(review.getStatus())
                .createdAt(review.getCreatedAt())
                .results(results)
                .build();
    }
}
