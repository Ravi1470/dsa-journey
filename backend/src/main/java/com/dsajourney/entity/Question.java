package com.dsajourney.entity;

import jakarta.persistence.*;
import java.time.Instant;

@Entity
@Table(name = "questions", uniqueConstraints = {
        @UniqueConstraint(name = "uk_questions_external_key", columnNames = "external_key")
}, indexes = {
        @Index(name = "idx_questions_topic", columnList = "topic_id"),
        @Index(name = "idx_questions_subtopic", columnList = "subtopic_id"),
        @Index(name = "idx_questions_number", columnList = "question_number"),
        @Index(name = "idx_questions_difficulty", columnList = "difficulty"),
        @Index(name = "idx_questions_platform", columnList = "platform"),
        @Index(name = "idx_questions_link_status", columnList = "link_verification_status"),
        @Index(name = "idx_questions_display_order", columnList = "display_order")
})
public class Question {

    public enum Difficulty {
        EASY, MEDIUM, HARD
    }

    public enum Platform {
        LEETCODE, GFG, TUF, CODING_NINJAS, INTERVIEWBIT, OTHER, UNAVAILABLE
    }

    public enum LinkVerificationStatus {
        VERIFIED, UNVERIFIED, UNAVAILABLE
    }

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "external_key", nullable = false, length = 200)
    private String externalKey;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "topic_id", nullable = false, foreignKey = @ForeignKey(name = "fk_questions_topic"))
    private Topic topic;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "subtopic_id", nullable = false, foreignKey = @ForeignKey(name = "fk_questions_subtopic"))
    private Subtopic subtopic;

    @Column(name = "question_number", nullable = false)
    private Integer questionNumber;

    @Column(nullable = false, length = 300)
    private String title;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 16)
    private Difficulty difficulty = Difficulty.MEDIUM;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 24)
    private Platform platform = Platform.TUF;

    @Column(name = "problem_url", length = 512)
    private String problemUrl;

    @Column(name = "original_source_url", length = 512)
    private String originalSourceUrl;

    @Column(name = "tuf_article_url", length = 512)
    private String tufArticleUrl;

    @Column(name = "leetcode_url", length = 512)
    private String leetcodeUrl;

    @Column(name = "gfg_url", length = 512)
    private String gfgUrl;

    @Enumerated(EnumType.STRING)
    @Column(name = "link_verification_status", nullable = false, length = 20)
    private LinkVerificationStatus linkVerificationStatus = LinkVerificationStatus.UNVERIFIED;

    @Column(name = "display_order", nullable = false)
    private Integer displayOrder;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt;

    @PrePersist
    protected void onCreate() {
        Instant now = Instant.now();
        this.createdAt = now;
        this.updatedAt = now;
    }

    @PreUpdate
    protected void onUpdate() {
        this.updatedAt = Instant.now();
    }

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
    public String getExternalKey() { return externalKey; }
    public void setExternalKey(String externalKey) { this.externalKey = externalKey; }
    public Topic getTopic() { return topic; }
    public void setTopic(Topic topic) { this.topic = topic; }
    public Subtopic getSubtopic() { return subtopic; }
    public void setSubtopic(Subtopic subtopic) { this.subtopic = subtopic; }
    public Integer getQuestionNumber() { return questionNumber; }
    public void setQuestionNumber(Integer questionNumber) { this.questionNumber = questionNumber; }
    public String getTitle() { return title; }
    public void setTitle(String title) { this.title = title; }
    public Difficulty getDifficulty() { return difficulty; }
    public void setDifficulty(Difficulty difficulty) { this.difficulty = difficulty; }
    public Platform getPlatform() { return platform; }
    public void setPlatform(Platform platform) { this.platform = platform; }
    public String getProblemUrl() { return problemUrl; }
    public void setProblemUrl(String problemUrl) { this.problemUrl = problemUrl; }
    public String getOriginalSourceUrl() { return originalSourceUrl; }
    public void setOriginalSourceUrl(String originalSourceUrl) { this.originalSourceUrl = originalSourceUrl; }
    public String getTufArticleUrl() { return tufArticleUrl; }
    public void setTufArticleUrl(String tufArticleUrl) { this.tufArticleUrl = tufArticleUrl; }
    public String getLeetcodeUrl() { return leetcodeUrl; }
    public void setLeetcodeUrl(String leetcodeUrl) { this.leetcodeUrl = leetcodeUrl; }
    public String getGfgUrl() { return gfgUrl; }
    public void setGfgUrl(String gfgUrl) { this.gfgUrl = gfgUrl; }
    public LinkVerificationStatus getLinkVerificationStatus() { return linkVerificationStatus; }
    public void setLinkVerificationStatus(LinkVerificationStatus linkVerificationStatus) { this.linkVerificationStatus = linkVerificationStatus; }
    public Integer getDisplayOrder() { return displayOrder; }
    public void setDisplayOrder(Integer displayOrder) { this.displayOrder = displayOrder; }
    public Instant getCreatedAt() { return createdAt; }
    public Instant getUpdatedAt() { return updatedAt; }
}
