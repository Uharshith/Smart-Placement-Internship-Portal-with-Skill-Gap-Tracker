package com.placement.repository;

import com.placement.entity.JobPosting;
import com.placement.entity.User;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface JobPostingRepository extends JpaRepository<JobPosting, Long> {
    List<JobPosting> findByOpenTrueOrderByCreatedAtDesc();
    List<JobPosting> findByRecruiterOrderByCreatedAtDesc(User recruiter);
    List<JobPosting> findAllByOrderByCreatedAtDesc();
}
