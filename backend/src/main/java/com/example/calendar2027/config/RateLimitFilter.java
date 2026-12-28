package com.example.calendar2027.config;

import java.io.IOException;
import java.time.Instant;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.atomic.AtomicInteger;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

import com.example.calendar2027.dto.ErrorResponse;
import com.fasterxml.jackson.databind.ObjectMapper;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;

@Component
public class RateLimitFilter extends OncePerRequestFilter {

    private static final long WINDOW_MILLIS = 60_000L;

    private final int maxPerMinute;
    private final ObjectMapper objectMapper;
    private final ConcurrentHashMap<String, CounterWindow> buckets = new ConcurrentHashMap<>();

    public RateLimitFilter(
            @Value("${app.rate-limit.max-per-minute:120}") int maxPerMinute,
            ObjectMapper objectMapper) {
        this.maxPerMinute = Math.max(10, maxPerMinute);
        this.objectMapper = objectMapper;
    }

    @Override
    protected boolean shouldNotFilter(HttpServletRequest request) {
        String path = request.getRequestURI();
        return "OPTIONS".equalsIgnoreCase(request.getMethod())
                || "/api/health".equals(path)
                || !path.startsWith("/api/");
    }

    @Override
    protected void doFilterInternal(
            HttpServletRequest request,
            HttpServletResponse response,
            FilterChain filterChain) throws ServletException, IOException {

        String clientKey = resolveClientIp(request);
        long now = System.currentTimeMillis();

        CounterWindow window = buckets.compute(clientKey, (key, existing) -> {
            if (existing == null || now - existing.windowStart >= WINDOW_MILLIS) {
                return new CounterWindow(now, new AtomicInteger(1));
            }
            existing.count.incrementAndGet();
            return existing;
        });

        int used = window.count.get();
        int remaining = Math.max(0, maxPerMinute - used);
        long resetSeconds = Math.max(1L, ((window.windowStart + WINDOW_MILLIS) - now + 999) / 1000);

        response.setHeader("X-RateLimit-Limit", String.valueOf(maxPerMinute));
        response.setHeader("X-RateLimit-Remaining", String.valueOf(remaining));

        if (used > maxPerMinute) {
            response.setStatus(HttpStatus.TOO_MANY_REQUESTS.value());
            response.setHeader("Retry-After", String.valueOf(resetSeconds));
            response.setContentType(MediaType.APPLICATION_JSON_VALUE);
            ErrorResponse body = ErrorResponse.of(
                    HttpStatus.TOO_MANY_REQUESTS,
                    "Rate limit exceeded. Try again in " + resetSeconds + " seconds.",
                    request.getRequestURI());
            objectMapper.writeValue(response.getWriter(), body);
            return;
        }

        // Light periodic cleanup to prevent unbounded growth in long-running processes
        if (buckets.size() > 10_000) {
            long cutoff = Instant.now().toEpochMilli() - (WINDOW_MILLIS * 2);
            buckets.entrySet().removeIf(e -> e.getValue().windowStart < cutoff);
        }

        filterChain.doFilter(request, response);
    }

    private String resolveClientIp(HttpServletRequest request) {
        String forwarded = request.getHeader("X-Forwarded-For");
        if (forwarded != null && !forwarded.isBlank()) {
            return forwarded.split(",")[0].trim();
        }
        return request.getRemoteAddr();
    }

    private static final class CounterWindow {
        final long windowStart;
        final AtomicInteger count;

        CounterWindow(long windowStart, AtomicInteger count) {
            this.windowStart = windowStart;
            this.count = count;
        }
    }
}
