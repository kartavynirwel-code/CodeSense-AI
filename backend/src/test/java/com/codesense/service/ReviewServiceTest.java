package com.codesense.service;

import com.codesense.dto.request.ReviewRequest;
import com.codesense.dto.response.ReviewResponse;
import com.codesense.model.Review;
import com.codesense.model.Review.ReviewStatus;
import com.codesense.model.ReviewResult;
import com.codesense.model.User;
import com.codesense.repository.ReviewRepository;
import com.codesense.repository.ReviewResultRepository;
import com.codesense.repository.UserRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

import static org.assertj.core.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
@DisplayName("ReviewService Tests")
class ReviewServiceTest {

    @Mock
    private ReviewRepository reviewRepository;

    @Mock
    private ReviewResultRepository reviewResultRepository;

    @Mock
    private UserRepository userRepository;

    @Mock
    private GitHubService gitHubService;

    @Mock
    private AIReviewService aiReviewService;

    @Mock
    private NotificationService notificationService;

    @InjectMocks
    private ReviewService reviewService;

    private User testUser;
    private Review testReview;
    private ReviewRequest reviewRequest;

    @BeforeEach
    void setUp() {
        testUser = User.builder()
                .id(1L)
                .name("John Doe")
                .email("john@example.com")
                .githubUsername("johndoe")
                .build();

        testReview = Review.builder()
                .id(1L)
                .user(testUser)
                .prUrl("https://github.com/owner/repo/pull/42")
                .repoName("owner/repo")
                .prNumber(42)
                .status(ReviewStatus.PENDING)
                .createdAt(LocalDateTime.now())
                .build();

        reviewRequest = new ReviewRequest();
        reviewRequest.setPrUrl("https://github.com/owner/repo/pull/42");
    }

    @Test
    @DisplayName("Should submit review and return PENDING status")
    void shouldSubmitReviewSuccessfully() {
        when(userRepository.findByEmail(anyString())).thenReturn(Optional.of(testUser));
        when(gitHubService.parsePRUrl(anyString())).thenReturn(
            java.util.Map.of("owner", "owner", "repo", "repo", "prNumber", "42")
        );
        when(reviewRepository.save(any(Review.class))).thenReturn(testReview);

        ReviewResponse response = reviewService.submitReview(reviewRequest, "john@example.com");

        assertThat(response).isNotNull();
        assertThat(response.getPrUrl()).isEqualTo("https://github.com/owner/repo/pull/42");
        assertThat(response.getStatus()).isEqualTo(ReviewStatus.PENDING);
        verify(reviewRepository).save(any(Review.class));
    }

    @Test
    @DisplayName("Should return all reviews for user ordered by date")
    void shouldGetAllReviewsForUser() {
        when(userRepository.findByEmail(anyString())).thenReturn(Optional.of(testUser));
        when(reviewRepository.findByUserIdOrderByCreatedAtDesc(anyLong())).thenReturn(List.of(testReview));
        when(reviewResultRepository.findByReviewId(anyLong())).thenReturn(List.of());

        List<ReviewResponse> reviews = reviewService.getAllReviews("john@example.com");

        assertThat(reviews).hasSize(1);
        assertThat(reviews.get(0).getId()).isEqualTo(1L);
    }

    @Test
    @DisplayName("Should get review by id for owner")
    void shouldGetReviewByIdForOwner() {
        when(userRepository.findByEmail(anyString())).thenReturn(Optional.of(testUser));
        when(reviewRepository.findById(1L)).thenReturn(Optional.of(testReview));
        when(reviewResultRepository.findByReviewId(1L)).thenReturn(List.of());

        ReviewResponse response = reviewService.getReviewById(1L, "john@example.com");

        assertThat(response).isNotNull();
        assertThat(response.getId()).isEqualTo(1L);
        assertThat(response.getRepoName()).isEqualTo("owner/repo");
    }

    @Test
    @DisplayName("Should delete review successfully")
    void shouldDeleteReviewSuccessfully() {
        when(userRepository.findByEmail(anyString())).thenReturn(Optional.of(testUser));
        when(reviewRepository.findById(1L)).thenReturn(Optional.of(testReview));
        when(reviewResultRepository.findByReviewId(1L)).thenReturn(List.of());

        assertThatCode(() -> reviewService.deleteReview(1L, "john@example.com"))
                .doesNotThrowAnyException();

        verify(reviewRepository).delete(testReview);
    }
}
