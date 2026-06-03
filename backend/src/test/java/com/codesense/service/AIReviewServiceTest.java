package com.codesense.service;

import com.codesense.model.ReviewResult;
import com.codesense.model.ReviewResult.Severity;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.ai.chat.client.ChatClient;

import java.util.List;

import static org.assertj.core.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
@DisplayName("AIReviewService Tests")
class AIReviewServiceTest {

    @Mock
    private ChatClient chatClient;

    @Mock
    private com.fasterxml.jackson.databind.ObjectMapper objectMapper;

    @InjectMocks
    private AIReviewService aiReviewService;

    @Test
    @DisplayName("Should return empty list when diff is null")
    void shouldReturnEmptyListForNullDiff() {
        List<ReviewResult> results = aiReviewService.reviewCode(null);
        assertThat(results).isEmpty();
        verifyNoInteractions(chatClient);
    }

    @Test
    @DisplayName("Should return empty list when diff is blank")
    void shouldReturnEmptyListForBlankDiff() {
        List<ReviewResult> results = aiReviewService.reviewCode("   ");
        assertThat(results).isEmpty();
        verifyNoInteractions(chatClient);
    }

    @Test
    @DisplayName("Should validate severity enum parsing")
    void shouldValidateSeverityEnumValues() {
        assertThat(Severity.values()).containsExactlyInAnyOrder(
            Severity.CRITICAL, Severity.WARNING, Severity.INFO
        );
    }

    @Test
    @DisplayName("Should validate category enum parsing")
    void shouldValidateCategoryEnumValues() {
        assertThat(ReviewResult.Category.values()).containsExactlyInAnyOrder(
            ReviewResult.Category.BUG,
            ReviewResult.Category.SECURITY,
            ReviewResult.Category.PERFORMANCE,
            ReviewResult.Category.QUALITY
        );
    }
}
