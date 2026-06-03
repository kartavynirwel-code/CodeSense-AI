package com.codesense.model;

import jakarta.persistence.*;
import lombok.*;

@Entity
@Table(name = "review_results")
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class ReviewResult {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "review_id", nullable = false)
    private Review review;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private Severity severity;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private Category category;

    @Column(nullable = false, columnDefinition = "TEXT")
    private String description;

    @Column(nullable = false, columnDefinition = "TEXT")
    private String suggestion;

    @Column(name = "file_name")
    private String fileName;

    @Column(name = "line_number")
    private Integer lineNumber;

    public enum Severity {
        CRITICAL,
        WARNING,
        INFO
    }

    public enum Category {
        BUG,
        SECURITY,
        PERFORMANCE,
        QUALITY
    }
}
