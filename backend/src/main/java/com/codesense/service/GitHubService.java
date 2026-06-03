package com.codesense.service;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Service;
import org.springframework.web.reactive.function.client.WebClient;

import java.util.HashMap;
import java.util.Map;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

@Service
@RequiredArgsConstructor
@Slf4j
public class GitHubService {

    private final WebClient.Builder webClientBuilder;

    @Value("${github.api.url}")
    private String githubApiUrl;

    @Value("${github.token}")
    private String githubToken;

    private static final Pattern PR_URL_PATTERN =
            Pattern.compile("https://github\\.com/([\\w.-]+)/([\\w.-]+)/pull/(\\d+)");

    public String getPRDiff(String prUrl) {
        Map<String, String> parsed = parsePRUrl(prUrl);
        String owner = parsed.get("owner");
        String repo = parsed.get("repo");
        String prNumber = parsed.get("prNumber");

        log.info("Fetching PR diff for {}/{}/pull/{}", owner, repo, prNumber);

        WebClient client = webClientBuilder
                .baseUrl(githubApiUrl)
                .defaultHeader(HttpHeaders.AUTHORIZATION, "Bearer " + githubToken)
                .defaultHeader(HttpHeaders.ACCEPT, "application/vnd.github.v3.diff")
                .build();

        try {
            String diff = client.get()
                    .uri("/repos/{owner}/{repo}/pulls/{number}", owner, repo, prNumber)
                    .retrieve()
                    .bodyToMono(String.class)
                    .block();

            String filesInfo = getChangedFiles(client, owner, repo, prNumber);

            return "=== PR Diff ===\n" + diff + "\n\n=== Changed Files ===\n" + filesInfo;
        } catch (Exception e) {
            log.error("Failed to fetch PR diff from GitHub: {}", e.getMessage());
            throw new RuntimeException("Failed to fetch PR diff from GitHub: " + e.getMessage());
        }
    }

    private String getChangedFiles(WebClient client, String owner, String repo, String prNumber) {
        try {
            return client.get()
                    .uri("/repos/{owner}/{repo}/pulls/{number}/files", owner, repo, prNumber)
                    .headers(headers -> headers.set(HttpHeaders.ACCEPT, MediaType.APPLICATION_JSON_VALUE))
                    .retrieve()
                    .bodyToMono(String.class)
                    .block();
        } catch (Exception e) {
            log.warn("Could not fetch changed files: {}", e.getMessage());
            return "[]";
        }
    }

    public Map<String, String> parsePRUrl(String prUrl) {
        Matcher matcher = PR_URL_PATTERN.matcher(prUrl);
        if (!matcher.matches()) {
            throw new IllegalArgumentException("Invalid GitHub PR URL: " + prUrl);
        }
        Map<String, String> result = new HashMap<>();
        result.put("owner", matcher.group(1));
        result.put("repo", matcher.group(2));
        result.put("prNumber", matcher.group(3));
        return result;
    }
}
