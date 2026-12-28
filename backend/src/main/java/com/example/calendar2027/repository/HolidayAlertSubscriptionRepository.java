package com.example.calendar2027.repository;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;

import com.example.calendar2027.entity.HolidayAlertSubscription;

public interface HolidayAlertSubscriptionRepository extends JpaRepository<HolidayAlertSubscription, Long> {

    Optional<HolidayAlertSubscription> findByWorkspaceKey(String workspaceKey);

    List<HolidayAlertSubscription> findByEnabledTrue();
}
