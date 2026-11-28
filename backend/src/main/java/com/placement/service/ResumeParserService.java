package com.placement.service;

import org.apache.pdfbox.Loader;
import org.apache.pdfbox.pdmodel.PDDocument;
import org.apache.pdfbox.text.PDFTextStripper;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Locale;
import java.util.Set;
import java.util.regex.Pattern;

@Service
public class ResumeParserService {

    private static final List<String> KNOWN_SKILLS = List.of(
            "Java", "Python", "JavaScript", "TypeScript", "C++", "C#", "Go", "Rust", "Kotlin",
            "Spring Boot", "React", "Next.js", "Angular", "Vue", "Node.js", "Express", "FastAPI", "Django", "Flask",
            "PostgreSQL", "MySQL", "MongoDB", "Redis", "SQL", "Vector Databases", "pgvector",
            "Docker", "Kubernetes", "AWS", "Azure", "GCP", "Terraform", "Linux", "CI/CD", "Git", "GitHub Actions",
            "REST APIs", "GraphQL", "Kafka", "Microservices", "System Design", "Data Structures",
            "PyTorch", "TensorFlow", "Scikit-Learn", "LangChain", "Pandas", "Machine Learning", "Deep Learning",
            "Tailwind CSS", "HTML", "CSS", "Figma", "JUnit", "Playwright"
    );

    public String extractTextFromPdf(MultipartFile file) throws IOException {
        byte[] bytes = file.getBytes();
        try (PDDocument document = Loader.loadPDF(bytes)) {
            PDFTextStripper stripper = new PDFTextStripper();
            String text = stripper.getText(document);
            return text == null ? "" : text.replaceAll("\\s+", " ").trim();
        }
    }

    public Set<String> extractKnownSkills(String text) {
        Set<String> found = new LinkedHashSet<>();
        if (text == null || text.isBlank()) {
            return found;
        }
        String lower = text.toLowerCase(Locale.ROOT);
        for (String skill : KNOWN_SKILLS) {
            String escaped = Pattern.quote(skill.toLowerCase(Locale.ROOT));
            Pattern pattern = Pattern.compile("(?<![a-z0-9])" + escaped + "(?![a-z0-9])");
            if (pattern.matcher(lower).find()) {
                found.add(skill);
            }
        }
        return found;
    }
}
