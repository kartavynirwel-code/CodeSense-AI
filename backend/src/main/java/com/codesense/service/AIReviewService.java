package com.codesense.service;

import com.codesense.model.ReviewResult;
import com.codesense.model.ReviewResult.Category;
import com.codesense.model.ReviewResult.Severity;
import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.ai.chat.client.ChatClient;
import org.springframework.stereotype.Service;

import java.util.ArrayList;
import java.util.List;
import java.util.Map;

@Service
@RequiredArgsConstructor
@Slf4j
public class AIReviewService {

    private final ChatClient chatClient;
    private final ObjectMapper objectMapper;

    private static final String REVIEW_PROMPT_TEMPLATE = """
            You are an expert code reviewer with deep knowledge of security, performance, and best practices.
            Analyze this GitHub PR diff and find all issues.

            For each issue, provide a JSON object with these exact fields:
            - severity: CRITICAL, WARNING, or INFO
            - category: BUG, SECURITY, PERFORMANCE, or QUALITY
            - description: A clear explanation of what is wrong
            - suggestion: A concrete, actionable suggestion on how to fix it
            - fileName: The name of the affected file
            - lineNumber: The approximate line number where the issue occurs (integer)

            PR Diff to analyze:
            %s

            Return ONLY a valid JSON array of issue objects. No markdown, no explanation text, no code blocks.
            If no issues are found, return an empty JSON array: []
            """;

    public List<ReviewResult> reviewCode(String diff) {
        if (diff == null || diff.isBlank()) {
            log.warn("Empty diff provided for review");
            return new ArrayList<>();
        }

        String prompt = String.format(REVIEW_PROMPT_TEMPLATE, diff);

        try {
            String response = chatClient.prompt()
                    .user(prompt)
                    .call()
                    .content();

            log.debug("AI review response received, length: {}", response.length());
            return parseReviewResults(response);
        } catch (Exception e) {
            log.error("AI review failed: {}", e.getMessage());
            throw new RuntimeException("AI review processing failed: " + e.getMessage());
        }
    }

    private List<ReviewResult> parseReviewResults(String jsonResponse) {
        try {
            String cleanJson = jsonResponse.trim();
            if (cleanJson.startsWith("```")) {
                cleanJson = cleanJson.replaceAll("```json\\n?", "").replaceAll("```\\n?", "").trim();
            }

            List<Map<String, Object>> items = objectMapper.readValue(
                    cleanJson, new TypeReference<List<Map<String, Object>>>() {}
            );

            List<ReviewResult> results = new ArrayList<>();
            for (Map<String, Object> item : items) {
                ReviewResult result = ReviewResult.builder()
                        .severity(parseSeverity((String) item.get("severity")))
                        .category(parseCategory((String) item.get("category")))
                        .description((String) item.getOrDefault("description", "No description provided"))
                        .suggestion((String) item.getOrDefault("suggestion", "No suggestion provided"))
                        .fileName((String) item.getOrDefault("fileName", "Unknown"))
                        .lineNumber(parseLineNumber(item.get("lineNumber")))
                        .build();
                results.add(result);
            }

            log.info("Parsed {} review results from AI response", results.size());
            return results;
        } catch (Exception e) {
            log.error("Failed to parse AI response as JSON: {}", e.getMessage());
            return new ArrayList<>();
        }
    }

    private Severity parseSeverity(String value) {
        if (value == null) return Severity.INFO;
        try {
            return Severity.valueOf(value.toUpperCase());
        } catch (IllegalArgumentException e) {
            return Severity.INFO;
        }
    }

    private Category parseCategory(String value) {
        if (value == null) return Category.QUALITY;
        try {
            return Category.valueOf(value.toUpperCase());
        } catch (IllegalArgumentException e) {
            return Category.QUALITY;
        }
    }

    private Integer parseLineNumber(Object value) {
        if (value == null) return 0;
        if (value instanceof Integer i) return i;
        if (value instanceof Number n) return n.intValue();
        try {
            return Integer.parseInt(value.toString());
        } catch (NumberFormatException e) {
            return 0;
        }
    }
}
