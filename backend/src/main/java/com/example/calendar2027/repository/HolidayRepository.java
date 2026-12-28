package com.example.calendar2027.repository;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;

import com.example.calendar2027.entity.Holiday;

public interface HolidayRepository extends JpaRepository<Holiday, Long> {

    List<Holiday> findByYearAndRegionOrderByHolidayDateAscTitleAsc(Integer year, String region);

    List<Holiday> findByYearAndRegionAndCategoryOrderByHolidayDateAscTitleAsc(
            Integer year, String region, String category);

    List<Holiday> findByHolidayDateAndCategoryNotOrderByTitleAsc(LocalDate holidayDate, String excludedCategory);

    Optional<Holiday> findFirstByHolidayDateGreaterThanEqualAndCategoryNotOrderByHolidayDateAscTitleAsc(
            LocalDate fromDate, String excludedCategory);

    long countByYearAndRegionAndCategoryNot(Integer year, String region, String excludedCategory);

    boolean existsByRegionAndHolidayDateAndTitle(String region, LocalDate holidayDate, String title);
}
