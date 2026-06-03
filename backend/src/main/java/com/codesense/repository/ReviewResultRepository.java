package com.codesense.repository;

import com.codesense.model.ReviewResult;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface ReviewResultRepository extends JpaRepository<ReviewResult, Long> {

    List<ReviewResult> findByReviewId(Long reviewId);

    List<ReviewResult> findByReviewIdOrderBySeverityAsc(Long reviewId);
}
