package com.example.calendar2027.controller;

import java.net.URI;
import java.net.URLEncoder;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.time.LocalDate;
import java.time.temporal.ChronoUnit;
import java.util.Base64;
import java.util.LinkedHashMap;
import java.util.Map;
import java.util.regex.Pattern;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.example.calendar2027.exception.ApiException;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

/**
 * Composes a calendar note reminder with live Open-Meteo weather details for that date.
 * - Always returns a formatted message plus WhatsApp/SMS links.
 * - When TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN, and TWILIO_FROM_NUMBER env vars are configured,
 *   delivers an automated SMS via Twilio REST API (no external SDK required).
 */
@RestController
@RequestMapping("/api/reminders")
public class ReminderController {

    private static final Pattern PHONE_PATTERN = Pattern.compile("^\\+?[0-9][0-9\\s()-]{6,18}$");

    private final ObjectMapper objectMapper;
    private final HttpClient httpClient;
    private final String twilioSid;
    private final String twilioToken;
    private final String twilioFrom;

    public ReminderController(
            ObjectMapper objectMapper,
            @Value("${TWILIO_ACCOUNT_SID:}") String twilioSid,
            @Value("${TWILIO_AUTH_TOKEN:}") String twilioToken,
            @Value("${TWILIO_FROM_NUMBER:}") String twilioFrom) {
        this.objectMapper = objectMapper;
        this.httpClient = HttpClient.newBuilder()
                .connectTimeout(Duration.ofSeconds(8))
                .build();
        this.twilioSid = twilioSid == null ? "" : twilioSid.trim();
        this.twilioToken = twilioToken == null ? "" : twilioToken.trim();
        this.twilioFrom = twilioFrom == null ? "" : twilioFrom.trim();
    }

    public record ReminderRequest(
            @NotBlank(message = "Mobile number is required.")
            @Size(max = 24, message = "Mobile number is too long.")
            String phone,

            @NotBlank(message = "Date is required (YYYY-MM-DD).")
            String date,

            @NotBlank(message = "Note content is required.")
            @Size(max = 5000, message = "Note content must be at most 5000 characters.")
            String note,

            String city,
            Double lat,
            Double lon
    ) {
    }

    @PostMapping("/send")
    public ResponseEntity<Map<String, Object>> sendReminder(@Valid @RequestBody ReminderRequest request) {
        String rawPhone = request.phone().trim();
        if (!PHONE_PATTERN.matcher(rawPhone).matches()) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Enter a valid mobile number (e.g. +919876543210).");
        }

        LocalDate targetDate;
        try {
            targetDate = LocalDate.parse(request.date().trim());
        } catch (Exception ex) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Invalid date. Expected YYYY-MM-DD.");
        }

        String normalizedDigits = rawPhone.replaceAll("[^0-9]", "");
        String e164Phone = rawPhone.startsWith("+") ? "+" + normalizedDigits : "+" + normalizedDigits;
        String city = (request.city() == null || request.city().isBlank()) ? "Vijayawada" : request.city().trim();
        double lat = request.lat() != null ? request.lat() : 16.5062;
        double lon = request.lon() != null ? request.lon() : 80.6480;

        String weatherSummary = fetchWeatherSummary(targetDate, city, lat, lon);
        String message = "Gridday Reminder (" + targetDate + ")\n"
                + "Note: " + request.note().trim() + "\n"
                + "Weather (" + city + "): " + weatherSummary;

        String encodedMsg = URLEncoder.encode(message, StandardCharsets.UTF_8).replace("+", "%20");
        String whatsappUrl = "https://wa.me/" + normalizedDigits + "?text=" + encodedMsg;
        String smsUrl = "sms:" + e164Phone + "?body=" + encodedMsg;

        boolean twilioConfigured = !twilioSid.isEmpty() && !twilioToken.isEmpty() && !twilioFrom.isEmpty();
        boolean delivered = false;
        String deliveryStatus = "ready_for_manual_send";
        String providerNote = "Set TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN, and TWILIO_FROM_NUMBER to enable automated SMS.";

        if (twilioConfigured) {
            try {
                sendTwilioSms(e164Phone, message);
                delivered = true;
                deliveryStatus = "sent_via_twilio";
                providerNote = "SMS sent to " + e164Phone;
            } catch (Exception ex) {
                deliveryStatus = "twilio_failed";
                providerNote = "Automated SMS failed: " + ex.getMessage();
            }
        }

        Map<String, Object> result = new LinkedHashMap<>();
        result.put("delivered", delivered);
        result.put("status", deliveryStatus);
        result.put("providerNote", providerNote);
        result.put("date", targetDate.toString());
        result.put("phone", e164Phone);
        result.put("city", city);
        result.put("weatherSummary", weatherSummary);
        result.put("message", message);
        result.put("whatsappUrl", whatsappUrl);
        result.put("smsUrl", smsUrl);
        return ResponseEntity.ok(result);
    }

    private String fetchWeatherSummary(LocalDate targetDate, String city, double lat, double lon) {
        long daysAhead = ChronoUnit.DAYS.between(LocalDate.now(), targetDate);
        if (daysAhead < 0) {
            return "Date is in the past (no live forecast).";
        }
        if (daysAhead > 15) {
            return "Live forecast unlocks within 16 days of " + targetDate + ".";
        }

        try {
            String url = "https://api.open-meteo.com/v1/forecast"
                    + "?latitude=" + lat
                    + "&longitude=" + lon
                    + "&timezone=auto"
                    + "&start_date=" + targetDate
                    + "&end_date=" + targetDate
                    + "&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max";

            HttpRequest req = HttpRequest.newBuilder(URI.create(url))
                    .timeout(Duration.ofSeconds(8))
                    .GET()
                    .build();

            HttpResponse<String> resp = httpClient.send(req, HttpResponse.BodyHandlers.ofString());
            if (resp.statusCode() != 200) {
                return "Weather service unavailable (HTTP " + resp.statusCode() + ").";
            }

            JsonNode daily = objectMapper.readTree(resp.body()).path("daily");
            if (!daily.has("temperature_2m_max") || daily.path("temperature_2m_max").isEmpty()) {
                return "No forecast available for " + targetDate + ".";
            }

            int code = daily.path("weather_code").path(0).asInt(0);
            double max = daily.path("temperature_2m_max").path(0).asDouble();
            double min = daily.path("temperature_2m_min").path(0).asDouble();
            int rain = daily.path("precipitation_probability_max").path(0).asInt(0);

            return describeWmo(code) + ", "
                    + Math.round(max) + "°C / " + Math.round(min) + "°C, "
                    + "rain chance " + rain + "%";
        } catch (Exception ex) {
            return "Unable to fetch live weather right now.";
        }
    }

    private void sendTwilioSms(String toPhone, String body) throws Exception {
        String form = "To=" + URLEncoder.encode(toPhone, StandardCharsets.UTF_8)
                + "&From=" + URLEncoder.encode(twilioFrom, StandardCharsets.UTF_8)
                + "&Body=" + URLEncoder.encode(body, StandardCharsets.UTF_8);

        String auth = Base64.getEncoder().encodeToString(
                (twilioSid + ":" + twilioToken).getBytes(StandardCharsets.UTF_8));

        HttpRequest req = HttpRequest.newBuilder(
                URI.create("https://api.twilio.com/2010-04-01/Accounts/" + twilioSid + "/Messages.json"))
                .timeout(Duration.ofSeconds(12))
                .header("Authorization", "Basic " + auth)
                .header("Content-Type", "application/x-www-form-urlencoded")
                .POST(HttpRequest.BodyPublishers.ofString(form))
                .build();

        HttpResponse<String> resp = httpClient.send(req, HttpResponse.BodyHandlers.ofString());
        if (resp.statusCode() < 200 || resp.statusCode() >= 300) {
            throw new IllegalStateException("Twilio HTTP " + resp.statusCode());
        }
    }

    private static String describeWmo(int code) {
        return switch (code) {
            case 0 -> "Clear sky";
            case 1 -> "Mainly clear";
            case 2 -> "Partly cloudy";
            case 3 -> "Overcast";
            case 45, 48 -> "Fog";
            case 51, 53, 55, 56, 57 -> "Drizzle";
            case 61, 63, 65, 66, 67 -> "Rain";
            case 71, 73, 75, 77, 85, 86 -> "Snow";
            case 80, 81, 82 -> "Rain showers";
            case 95, 96, 99 -> "Thunderstorm";
            default -> "Cloudy";
        };
    }
}
