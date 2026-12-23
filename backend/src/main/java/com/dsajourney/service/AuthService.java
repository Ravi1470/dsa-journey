package com.dsajourney.service;

import com.dsajourney.dto.AuthDtos.*;
import com.dsajourney.entity.StudyGoals;
import com.dsajourney.entity.User;
import com.dsajourney.exception.ApiException;
import com.dsajourney.repository.StudyGoalsRepository;
import com.dsajourney.repository.UserRepository;
import com.dsajourney.security.JwtService;
import org.springframework.http.HttpStatus;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class AuthService {

    private final UserRepository userRepository;
    private final StudyGoalsRepository studyGoalsRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;
    private final AuthenticationManager authenticationManager;

    public AuthService(
            UserRepository userRepository,
            StudyGoalsRepository studyGoalsRepository,
            PasswordEncoder passwordEncoder,
            JwtService jwtService,
            AuthenticationManager authenticationManager
    ) {
        this.userRepository = userRepository;
        this.studyGoalsRepository = studyGoalsRepository;
        this.passwordEncoder = passwordEncoder;
        this.jwtService = jwtService;
        this.authenticationManager = authenticationManager;
    }

    @Transactional
    public AuthResponse register(RegisterRequest req) {
        String email = req.email().trim().toLowerCase();
        if (userRepository.existsByEmail(email)) {
            throw new ApiException(HttpStatus.CONFLICT, "An account with this email already exists");
        }

        User user = new User();
        user.setName(req.name().trim());
        user.setEmail(email);
        user.setPassword(passwordEncoder.encode(req.password()));
        user.setThemePreference("dark");
        User saved = userRepository.save(user);

        StudyGoals goals = new StudyGoals();
        goals.setUser(saved);
        goals.setDailyTarget(3);
        goals.setWeeklyTarget(21);
        goals.setRevisionIntervals("1,3,7,14");
        studyGoalsRepository.save(goals);

        String token = jwtService.generateToken(saved.getId(), saved.getEmail());
        return new AuthResponse(token, toDto(saved));
    }

    public AuthResponse login(LoginRequest req) {
        String email = req.email().trim().toLowerCase();
        authenticationManager.authenticate(new UsernamePasswordAuthenticationToken(email, req.password()));
        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new ApiException(HttpStatus.UNAUTHORIZED, "Invalid credentials"));
        String token = jwtService.generateToken(user.getId(), user.getEmail());
        return new AuthResponse(token, toDto(user));
    }

    public User getCurrentUserEntity() {
        String email = SecurityContextHolder.getContext().getAuthentication().getName();
        return userRepository.findByEmail(email)
                .orElseThrow(() -> new ApiException(HttpStatus.UNAUTHORIZED, "User session invalid"));
    }

    public UserDto getCurrentUser() {
        return toDto(getCurrentUserEntity());
    }

    @Transactional
    public UserDto updateProfile(UpdateProfileRequest req) {
        User user = getCurrentUserEntity();
        user.setName(req.name().trim());
        if (req.themePreference() != null && !req.themePreference().isBlank()) {
            String pref = req.themePreference().trim().toLowerCase();
            if ("dark".equals(pref) || "light".equals(pref)) {
                user.setThemePreference(pref);
            }
        }
        return toDto(userRepository.save(user));
    }

    @Transactional
    public void updatePassword(UpdatePasswordRequest req) {
        User user = getCurrentUserEntity();
        if (!passwordEncoder.matches(req.currentPassword(), user.getPassword())) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Current password is incorrect");
        }
        user.setPassword(passwordEncoder.encode(req.newPassword()));
        userRepository.save(user);
    }

    public UserDto toDto(User u) {
        return new UserDto(u.getId(), u.getName(), u.getEmail(), u.getThemePreference(), u.getCreatedAt());
    }
}
