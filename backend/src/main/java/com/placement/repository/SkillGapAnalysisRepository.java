package com.placement.repository;

import com.placement.entity.SkillGapAnalysis;
import com.placement.entity.User;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface SkillGapAnalysisRepository extends JpaRepository<SkillGapAnalysis, Long> {
    List<SkillGapAnalysis> findByStudentOrderByCreatedAtDesc(User student);
}
