package com.example.calendar2027.controller;

import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;
import java.util.regex.Pattern;

import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.example.calendar2027.entity.Holiday;
import com.example.calendar2027.exception.ApiException;
import com.example.calendar2027.repository.HolidayRepository;

@RestController
@RequestMapping("/api/holidays")
public class HolidayController {

    private static final Set<String> VALID_CATEGORIES = Set.of("national", "state", "festival", "optional");
    private static final Pattern REGION_PATTERN = Pattern.compile("^[A-Za-z]{2}(-[A-Za-z0-9]{1,6})?$");

    private final HolidayRepository holidayRepository;

    public HolidayController(HolidayRepository holidayRepository) {
        this.holidayRepository = holidayRepository;
    }

    @GetMapping
    public Map<String, Object> getHolidays(
            @RequestParam(name = "year", defaultValue = "2027") Integer year,
            @RequestParam(name = "region", defaultValue = "IN-AP") String region,
            @RequestParam(name = "category", required = false) String category) {

        if (year == null || year < 2000 || year > 2100) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Year must be between 2000 and 2100.");
        }

        String normalizedRegion = region.trim().toUpperCase(Locale.ROOT);
        if (!REGION_PATTERN.matcher(normalizedRegion).matches()) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Invalid region format. Example: IN-AP.");
        }

        String normalizedCategory = null;
        List<Holiday> holidays;

        if (category != null && !category.isBlank()) {
            normalizedCategory = category.trim().toLowerCase(Locale.ROOT);
            if (!VALID_CATEGORIES.contains(normalizedCategory)) {
                throw new ApiException(
                        HttpStatus.BAD_REQUEST,
                        "Invalid category. Allowed values: national, state, festival, optional.");
            }
            holidays = holidayRepository.findByYearAndRegionAndCategoryOrderByHolidayDateAscTitleAsc(
                    year, normalizedRegion, normalizedCategory);
        } else {
            holidays = holidayRepository.findByYearAndRegionOrderByHolidayDateAscTitleAsc(
                    year, normalizedRegion);
        }

        List<Map<String, Object>> items = holidays.stream().map(h -> {
            Map<String, Object> row = new LinkedHashMap<>();
            row.put("id", h.getId());
            row.put("year", h.getYear());
            row.put("date", h.getHolidayDate().toString());
            row.put("title", h.getTitle());
            row.put("category", h.getCategory());
            row.put("region", h.getRegion());
            row.put("isTentative", h.isTentative());
            row.put("source", h.getSource());
            return row;
        }).toList();

        Map<String, Object> response = new LinkedHashMap<>();
        response.put("year", year);
        response.put("region", normalizedRegion);
        response.put("category", normalizedCategory);
        response.put("count", items.size());
        response.put("holidays", items);
        return response;
    }
}
