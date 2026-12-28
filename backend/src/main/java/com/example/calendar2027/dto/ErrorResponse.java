package com.example.calendar2027.dto;

import java.time.Instant;

import org.springframework.http.HttpStatus;

public record ErrorResponse(
        String error,
        String message,
        int status,
        String path,
        Instant timestamp
) {
    public static ErrorResponse of(HttpStatus status, String message, String path) {
        return new ErrorResponse(status.name(), message, status.value(), path, Instant.now());
    }
}
