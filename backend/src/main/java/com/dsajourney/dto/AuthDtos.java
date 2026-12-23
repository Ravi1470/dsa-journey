package com.dsajourney.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import java.time.Instant;

public class AuthDtos {

    public record RegisterRequest(
            @NotBlank(message = "Name is required") @Size(min = 2, max = 120) String name,
            @NotBlank(message = "Email is required") @Email(message = "Valid email is required") String email,
            @NotBlank(message = "Password is required") @Size(min = 6, max = 100, message = "Password must be at least 6 characters") String password
    ) {}

    public record LoginRequest(
            @NotBlank(message = "Email is required") @Email String email,
            @NotBlank(message = "Password is required") String password
    ) {}

    public record UpdateProfileRequest(
            @NotBlank(message = "Name is required") @Size(min = 2, max = 120) String name,
            String themePreference
    ) {}

    public record UpdatePasswordRequest(
            @NotBlank(message = "Current password is required") String currentPassword,
            @NotBlank(message = "New password is required") @Size(min = 6, max = 100) String newPassword
    ) {}

    public record UserDto(
            Long id,
            String name,
            String email,
            String themePreference,
            Instant createdAt
    ) {}

    public record AuthResponse(
            String token,
            UserDto user
    ) {}
}
