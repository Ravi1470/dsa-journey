-- DSA Journey - Complete Striver A2Z DSA Tracker Database Schema
-- MySQL 8.0+

CREATE DATABASE IF NOT EXISTS dsa_journey
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE dsa_journey;

-- 1. Users Table
CREATE TABLE IF NOT EXISTS users (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(120) NOT NULL,
    email VARCHAR(190) NOT NULL,
    password VARCHAR(255) NOT NULL,
    theme_preference VARCHAR(32) NOT NULL DEFAULT 'dark',
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT uk_users_email UNIQUE (email)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 2. Topics (Modules) Table
CREATE TABLE IF NOT EXISTS topics (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    external_key VARCHAR(120) NOT NULL,
    name VARCHAR(255) NOT NULL,
    description TEXT,
    display_order INT NOT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT uk_topics_external_key UNIQUE (external_key),
    INDEX idx_topics_order (display_order)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 3. Subtopics Table
CREATE TABLE IF NOT EXISTS subtopics (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    topic_id BIGINT NOT NULL,
    external_key VARCHAR(160) NOT NULL,
    name VARCHAR(255) NOT NULL,
    display_order INT NOT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT fk_subtopics_topic FOREIGN KEY (topic_id) REFERENCES topics(id) ON DELETE CASCADE,
    CONSTRAINT uk_subtopics_topic_key UNIQUE (topic_id, external_key),
    INDEX idx_subtopics_topic_order (topic_id, display_order)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 4. Questions Table
CREATE TABLE IF NOT EXISTS questions (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    external_key VARCHAR(200) NOT NULL,
    topic_id BIGINT NOT NULL,
    subtopic_id BIGINT NOT NULL,
    question_number INT NOT NULL,
    title VARCHAR(300) NOT NULL,
    difficulty ENUM('EASY', 'MEDIUM', 'HARD') NOT NULL DEFAULT 'MEDIUM',
    platform ENUM('LEETCODE', 'GFG', 'TUF', 'CODING_NINJAS', 'INTERVIEWBIT', 'OTHER', 'UNAVAILABLE') NOT NULL DEFAULT 'TUF',
    problem_url VARCHAR(512) NULL,
    original_source_url VARCHAR(512) NULL,
    tuf_article_url VARCHAR(512) NULL,
    leetcode_url VARCHAR(512) NULL,
    gfg_url VARCHAR(512) NULL,
    link_verification_status ENUM('VERIFIED', 'UNVERIFIED', 'UNAVAILABLE') NOT NULL DEFAULT 'UNVERIFIED',
    display_order INT NOT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT fk_questions_topic FOREIGN KEY (topic_id) REFERENCES topics(id) ON DELETE CASCADE,
    CONSTRAINT fk_questions_subtopic FOREIGN KEY (subtopic_id) REFERENCES subtopics(id) ON DELETE CASCADE,
    CONSTRAINT uk_questions_external_key UNIQUE (external_key),
    INDEX idx_questions_topic (topic_id),
    INDEX idx_questions_subtopic (subtopic_id),
    INDEX idx_questions_number (question_number),
    INDEX idx_questions_difficulty (difficulty),
    INDEX idx_questions_platform (platform),
    INDEX idx_questions_link_status (link_verification_status),
    INDEX idx_questions_display_order (display_order)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 5. User Progress Table
CREATE TABLE IF NOT EXISTS user_progress (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    user_id BIGINT NOT NULL,
    question_id BIGINT NOT NULL,
    status ENUM('NOT_STARTED', 'IN_PROGRESS', 'SOLVED', 'NEED_REVISION') NOT NULL DEFAULT 'NOT_STARTED',
    personal_notes TEXT NULL,
    solved_at TIMESTAMP NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT fk_user_progress_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    CONSTRAINT fk_user_progress_question FOREIGN KEY (question_id) REFERENCES questions(id) ON DELETE CASCADE,
    CONSTRAINT uk_user_progress_user_question UNIQUE (user_id, question_id),
    INDEX idx_user_progress_user_status (user_id, status),
    INDEX idx_user_progress_solved_at (user_id, solved_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 6. Revision Table
CREATE TABLE IF NOT EXISTS revision (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    user_id BIGINT NOT NULL,
    question_id BIGINT NOT NULL,
    revision_count INT NOT NULL DEFAULT 0,
    last_revision_date DATE NULL,
    next_revision_date DATE NULL,
    notes TEXT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT fk_revision_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    CONSTRAINT fk_revision_question FOREIGN KEY (question_id) REFERENCES questions(id) ON DELETE CASCADE,
    CONSTRAINT uk_revision_user_question UNIQUE (user_id, question_id),
    INDEX idx_revision_user_next_date (user_id, next_revision_date)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 7. Daily Activity Table
CREATE TABLE IF NOT EXISTS daily_activity (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    user_id BIGINT NOT NULL,
    activity_date DATE NOT NULL,
    questions_solved INT NOT NULL DEFAULT 0,
    questions_revised INT NOT NULL DEFAULT 0,
    CONSTRAINT fk_daily_activity_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    CONSTRAINT uk_daily_activity_user_date UNIQUE (user_id, activity_date),
    INDEX idx_daily_activity_user_date (user_id, activity_date)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 8. Study Goals & Revision Schedule Config Table
CREATE TABLE IF NOT EXISTS study_goals (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    user_id BIGINT NOT NULL,
    daily_target INT NOT NULL DEFAULT 3,
    weekly_target INT NOT NULL DEFAULT 21,
    target_completion_date DATE NULL,
    revision_intervals VARCHAR(100) NOT NULL DEFAULT '1,3,7,14',
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT fk_study_goals_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    CONSTRAINT uk_study_goals_user UNIQUE (user_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
