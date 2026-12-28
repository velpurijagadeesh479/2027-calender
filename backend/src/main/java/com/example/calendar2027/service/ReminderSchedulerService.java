package com.example.calendar2027.service;

import java.net.URI;
import java.net.URLEncoder;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.ZoneId;
import java.time.temporal.ChronoUnit;
import java.util.Base64;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.example.calendar2027.entity.Holiday;
import com.example.calendar2027.entity.HolidayAlertSubscription;
import com.example.calendar2027.entity.Reminder;
import com.example.calendar2027.repository.HolidayAlertSubscriptionRepository;
import com.example.calendar2027.repository.HolidayRepository;
import com.example.calendar2027.repository.ReminderRepository;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;

/**
 * Automatically checks every morning (default 08:00 IST):
 * 1. Due personal note reminders -> delivers note + weather via Twilio SMS (or WhatsApp).
 * 2. Public holidays (excluding optional) -> delivers WhatsApp holiday alert + weather to subscribed phones.
 */
@Service
public class ReminderSchedulerService {

    private static final Logger log = LoggerFactory.getLogger(ReminderSchedulerService.class);

    private final ReminderRepository reminderRepository;
    private final HolidayRepository holidayRepository;
    private final HolidayAlertSubscriptionRepository subscriptionRepository;
    private final ObjectMapper objectMapper;
    private final HttpClient httpClient;
    private final String twilioSid;
    private final String twilioToken;
    private final String twilioFrom;
    private final String twilioWhatsappFrom;
    private final String reminderCron;
    private final String reminderZone;

    public ReminderSchedulerService(
            ReminderRepository reminderRepository,
            HolidayRepository holidayRepository,
            HolidayAlertSubscriptionRepository subscriptionRepository,
            ObjectMapper objectMapper,
            @Value("${TWILIO_ACCOUNT_SID:}") String twilioSid,
            @Value("${TWILIO_AUTH_TOKEN:}") String twilioToken,
            @Value("${TWILIO_FROM_NUMBER:}") String twilioFrom,
            @Value("${TWILIO_WHATSAPP_FROM:}") String twilioWhatsappFrom,
            @Value("${app.reminders.cron:0 0 8 * * *}") String reminderCron,
            @Value("${app.reminders.zone:Asia/Kolkata}") String reminderZone) {
        this.reminderRepository = reminderRepository;
        this.holidayRepository = holidayRepository;
        this.subscriptionRepository = subscriptionRepository;
        this.objectMapper = objectMapper;
        this.httpClient = HttpClient.newBuilder()
                .connectTimeout(Duration.ofSeconds(8))
                .build();
        this.twilioSid = clean(twilioSid);
        this.twilioToken = clean(twilioToken);
        this.twilioFrom = clean(twilioFrom);
        this.twilioWhatsappFrom = normalizeWhatsappSender(clean(twilioWhatsappFrom));
        this.reminderCron = reminderCron;
        this.reminderZone = reminderZone;
    }

    public boolean isSmsConfigured() {
        return !twilioSid.isEmpty() && !twilioToken.isEmpty() && !twilioFrom.isEmpty();
    }

    public boolean isWhatsappConfigured() {
        return !twilioSid.isEmpty() && !twilioToken.isEmpty() && !twilioWhatsappFrom.isEmpty();
    }

    public boolean isAnyGatewayConfigured() {
        return isSmsConfigured() || isWhatsappConfigured();
    }

    public String getReminderCron() { return reminderCron; }
    public String getReminderZone() { return reminderZone; }

    public String getActiveNoteSender() {
        return isSmsConfigured() ? twilioFrom : twilioWhatsappFrom;
    }

    public String formatNoteDestination(String e164Phone) {
        return isSmsConfigured() ? e164Phone : "whatsapp:" + e164Phone;
    }

    public String getWhatsappSender() {
        return twilioWhatsappFrom;
    }

    public String formatWhatsappDestination(String e164Phone) {
        return "whatsapp:" + e164Phone;
    }

    @Scheduled(cron = "${app.reminders.cron:0 0 8 * * *}", zone = "${app.reminders.zone:Asia/Kolkata}")
    public void runDailyMorningJob() {
        LocalDate today = LocalDate.now(ZoneId.of(reminderZone));
        Map<String, Object> result = dispatchAllForDate(today);
        log.info("Daily reminder & holiday alert run for {}: {}", today, result);
    }

    @Transactional
    public Map<String, Object> dispatchAllForDate(LocalDate targetDate) {
        Map<String, Object> noteSummary = dispatchDueReminders(targetDate);
        Map<String, Object> holidaySummary = dispatchPublicHolidayWhatsappAlerts(targetDate);

        Map<String, Object> combined = new LinkedHashMap<>();
        combined.put("date", targetDate.toString());
        combined.put("notes", noteSummary);
        combined.put("publicHolidayWhatsapp", holidaySummary);
        return combined;
    }

    @Transactional
    public Map<String, Object> dispatchDueReminders(LocalDate targetDate) {
        List<Reminder> due = reminderRepository.findByNoteDateAndEnabledTrue(targetDate);
        int sent = 0;
        int failed = 0;
        int awaitingGateway = 0;
        int skipped = 0;

        for (Reminder r : due) {
            if (targetDate.equals(r.getLastSentDate())) {
                skipped++;
                continue;
            }
            String weather = fetchWeatherSummary(targetDate, r.getCity(), r.getLat(), r.getLon());
            String message = composeMessage(targetDate, r.getContent(), r.getCity(), weather);

            if (!isAnyGatewayConfigured()) {
                r.setLastStatus("awaiting_gateway");
                r.setLastError("Configure TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN, and TWILIO_FROM_NUMBER (or TWILIO_WHATSAPP_FROM).");
                r.setUpdatedAt(LocalDateTime.now());
                reminderRepository.save(r);
                awaitingGateway++;
                continue;
            }

            try {
                sendTwilioMessage(getActiveNoteSender(), formatNoteDestination(r.getPhone()), message);
                r.setLastSentDate(targetDate);
                r.setLastStatus(isSmsConfigured() ? "sent_sms" : "sent_whatsapp");
                r.setLastError(null);
                r.setUpdatedAt(LocalDateTime.now());
                reminderRepository.save(r);
                sent++;
            } catch (Exception ex) {
                r.setLastStatus("failed");
                r.setLastError(truncate(ex.getMessage(), 250));
                r.setUpdatedAt(LocalDateTime.now());
                reminderRepository.save(r);
                failed++;
                log.warn("Failed to deliver note reminder {} to {}: {}", r.getId(), r.getPhone(), ex.getMessage());
            }
        }

        Map<String, Object> summary = new LinkedHashMap<>();
        summary.put("date", targetDate.toString());
        summary.put("due", due.size());
        summary.put("sent", sent);
        summary.put("failed", failed);
        summary.put("awaitingGateway", awaitingGateway);
        summary.put("skippedAlreadySent", skipped);
        summary.put("gatewayConfigured", isAnyGatewayConfigured());
        return summary;
    }

    @Transactional
    public Map<String, Object> dispatchPublicHolidayWhatsappAlerts(LocalDate targetDate) {
        List<Holiday> publicHolidays = holidayRepository.findByHolidayDateAndCategoryNotOrderByTitleAsc(
                targetDate, "optional");

        Map<String, Object> summary = new LinkedHashMap<>();
        summary.put("date", targetDate.toString());
        summary.put("isPublicHoliday", !publicHolidays.isEmpty());
        summary.put("holidays", publicHolidays.stream().map(Holiday::getTitle).toList());
        summary.put("whatsappConfigured", isWhatsappConfigured());

        if (publicHolidays.isEmpty()) {
            summary.put("sent", 0);
            summary.put("failed", 0);
            summary.put("awaitingWhatsappGateway", 0);
            summary.put("skippedAlreadySent", 0);
            return summary;
        }

        String titles = publicHolidays.stream()
                .map(h -> h.getTitle() + " (" + capitalize(h.getCategory()) + (h.isTentative() ? ", tentative" : "") + ")")
                .collect(Collectors.joining(", "));

        List<HolidayAlertSubscription> subs = subscriptionRepository.findByEnabledTrue();
        int sent = 0;
        int failed = 0;
        int awaitingGateway = 0;
        int skipped = 0;

        for (HolidayAlertSubscription sub : subs) {
            if (targetDate.equals(sub.getLastHolidaySentDate())) {
                skipped++;
                continue;
            }
            String weather = fetchWeatherSummary(targetDate, sub.getCity(), sub.getLat(), sub.getLon());
            String message = composePublicHolidayMessage(targetDate, titles, sub.getCity(), weather);

            if (!isWhatsappConfigured()) {
                sub.setLastStatus("awaiting_whatsapp_gateway");
                sub.setLastError("Set TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN, and TWILIO_WHATSAPP_FROM to send WhatsApp alerts.");
                sub.setUpdatedAt(LocalDateTime.now());
                subscriptionRepository.save(sub);
                awaitingGateway++;
                continue;
            }

            try {
                sendTwilioMessage(getWhatsappSender(), formatWhatsappDestination(sub.getPhone()), message);
                sub.setLastHolidaySentDate(targetDate);
                sub.setLastStatus("sent_whatsapp");
                sub.setLastError(null);
                sub.setUpdatedAt(LocalDateTime.now());
                subscriptionRepository.save(sub);
                sent++;
            } catch (Exception ex) {
                sub.setLastStatus("failed");
                sub.setLastError(truncate(ex.getMessage(), 250));
                sub.setUpdatedAt(LocalDateTime.now());
                subscriptionRepository.save(sub);
                failed++;
                log.warn("Failed to deliver WhatsApp holiday alert to {}: {}", sub.getPhone(), ex.getMessage());
            }
        }

        summary.put("subscribers", subs.size());
        summary.put("sent", sent);
        summary.put("failed", failed);
        summary.put("awaitingWhatsappGateway", awaitingGateway);
        summary.put("skippedAlreadySent", skipped);
        return summary;
    }

    public String composeMessage(LocalDate date, String note, String city, String weatherSummary) {
        return "Gridday Reminder (" + date + ")\n"
                + "Note: " + note.trim() + "\n"
                + "Weather (" + city + "): " + weatherSummary;
    }

    public String composePublicHolidayMessage(LocalDate date, String holidayTitles, String city, String weatherSummary) {
        return "Gridday Public Holiday (" + date + ")\n"
                + "Today is a public holiday: " + holidayTitles + "\n"
                + "Weather (" + city + "): " + weatherSummary;
    }

    public String fetchWeatherSummary(LocalDate targetDate, String city, double lat, double lon) {
        LocalDate today = LocalDate.now(ZoneId.of(reminderZone));
        long daysAhead = ChronoUnit.DAYS.between(today, targetDate);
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

    public void sendTwilioMessage(String from, String to, String body) throws Exception {
        String form = "To=" + URLEncoder.encode(to, StandardCharsets.UTF_8)
                + "&From=" + URLEncoder.encode(from, StandardCharsets.UTF_8)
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

    private static String normalizeWhatsappSender(String raw) {
        if (raw.isEmpty()) return "";
        return raw.startsWith("whatsapp:") ? raw : "whatsapp:" + raw;
    }

    private static String capitalize(String s) {
        if (s == null || s.isEmpty()) return "";
        return Character.toUpperCase(s.charAt(0)) + s.substring(1);
    }

    private static String clean(String v) {
        return v == null ? "" : v.trim();
    }

    private static String truncate(String s, int max) {
        if (s == null) return "Unknown error";
        return s.length() <= max ? s : s.substring(0, max);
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
