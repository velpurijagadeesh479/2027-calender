package com.example.calendar2027.repository;

import java.time.LocalDate;
import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;

import com.example.calendar2027.entity.Holiday;

public interface HolidayRepository extends JpaRepository<Holiday, Long> {

    List<Holiday> findByYearAndRegionOrderByHolidayDateAscTitleAsc(Integer year, String region);

    List<Holiday> findByYearAndRegionAndCategoryOrderByHolidayDateAscTitleAsc(
            Integer year, String region, String category);

    boolean existsByRegionAndHolidayDateAndTitle(String region, LocalDate holidayDate, String title);
}
