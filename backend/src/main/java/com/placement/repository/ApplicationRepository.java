package com.placement.repository;

import com.placement.entity.Application;
import com.placement.entity.JobPosting;
import com.placement.entity.User;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface ApplicationRepository extends JpaRepository<Application, Long> {
    List<Application> findByStudentOrderByAppliedAtDesc(User student);
    List<Application> findByJobOrderByMatchScoreDesc(JobPosting job);
    Optional<Application> findByJobAndStudent(JobPosting job, User student);
    long countByJob(JobPosting job);
    long countByStatus(Application.Status status);
}
