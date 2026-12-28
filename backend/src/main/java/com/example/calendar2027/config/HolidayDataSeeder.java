package com.example.calendar2027.config;

import java.time.LocalDate;
import java.util.List;

import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import com.example.calendar2027.entity.Holiday;
import com.example.calendar2027.repository.HolidayRepository;

/**
 * Idempotently seeds the verified 2027 Andhra Pradesh (IN-AP) holiday list
 * from G.O. Rt. No. 2231 (dated 30 November 2026): 23 General + 32 Optional = 55 rows.
 * Safe to run on every startup against both H2 and PostgreSQL.
 */
@Component
public class HolidayDataSeeder implements ApplicationRunner {

    private static final String REGION = "IN-AP";
    private static final int YEAR = 2027;

    private final HolidayRepository holidayRepository;

    public HolidayDataSeeder(HolidayRepository holidayRepository) {
        this.holidayRepository = holidayRepository;
    }

    @Override
    @Transactional
    public void run(ApplicationArguments args) {
        List<Holiday> seed = List.of(
                // Annexure-I: 23 General Holidays
                h("2027-01-14", "Bhogi", "festival", false, "AP G.O. Rt. No. 2231 (30 Nov 2026) - Annexure-I (General)"),
                h("2027-01-15", "Makara Sankranti", "festival", false, "AP G.O. Rt. No. 2231 (30 Nov 2026) - Annexure-I (General)"),
                h("2027-01-16", "Kanuma", "festival", false, "AP G.O. Rt. No. 2231 (30 Nov 2026) - Annexure-I (General)"),
                h("2027-01-26", "Republic Day", "national", false, "AP G.O. Rt. No. 2231 (30 Nov 2026) - Annexure-I (General)"),
                h("2027-03-06", "Maha Sivaratri", "festival", false, "AP G.O. Rt. No. 2231 (30 Nov 2026) - Annexure-I (General)"),
                h("2027-03-10", "Eid-ul-Fitr (Ramzan)", "festival", true, "AP G.O. Rt. No. 2231 (30 Nov 2026) - Annexure-I (General; subject to moon sighting)"),
                h("2027-03-22", "Holi", "festival", false, "AP G.O. Rt. No. 2231 (30 Nov 2026) - Annexure-I (General)"),
                h("2027-03-26", "Good Friday", "festival", false, "AP G.O. Rt. No. 2231 (30 Nov 2026) - Annexure-I (General)"),
                h("2027-04-05", "Babu Jagjivan Ram's Birthday", "state", false, "AP G.O. Rt. No. 2231 (30 Nov 2026) - Annexure-I (General)"),
                h("2027-04-07", "Ugadi", "state", false, "AP G.O. Rt. No. 2231 (30 Nov 2026) - Annexure-I (General)"),
                h("2027-04-14", "Dr. B.R. Ambedkar's Birthday", "state", false, "AP G.O. Rt. No. 2231 (30 Nov 2026) - Annexure-I (General)"),
                h("2027-04-15", "Sri Rama Navami", "festival", false, "AP G.O. Rt. No. 2231 (30 Nov 2026) - Annexure-I (General)"),
                h("2027-05-17", "Eid-ul-Adha (Bakrid)", "festival", true, "AP G.O. Rt. No. 2231 (30 Nov 2026) - Annexure-I (General; subject to moon sighting)"),
                h("2027-06-16", "10th Moharrum (Shahadat Imam Hussain R.A.)", "festival", true, "AP G.O. Rt. No. 2231 (30 Nov 2026) - Annexure-I (General; subject to moon sighting)"),
                h("2027-08-13", "Vara Lakshmi Vratham", "festival", false, "AP G.O. Rt. No. 2231 (30 Nov 2026) - Annexure-I (General)"),
                h("2027-08-15", "Independence Day / Milad-un-Nabi", "national", true, "AP G.O. Rt. No. 2231 (30 Nov 2026) - Annexure-I (General; Sunday; Milad-un-Nabi subject to moon sighting)"),
                h("2027-08-24", "Sri Krishna Ashtami", "festival", false, "AP G.O. Rt. No. 2231 (30 Nov 2026) - Annexure-I (General)"),
                h("2027-09-04", "Vinayaka Chavithi", "festival", false, "AP G.O. Rt. No. 2231 (30 Nov 2026) - Annexure-I (General)"),
                h("2027-10-02", "Mahatma Gandhi Jayanthi", "national", false, "AP G.O. Rt. No. 2231 (30 Nov 2026) - Annexure-I (General)"),
                h("2027-10-07", "Durgashtami", "festival", false, "AP G.O. Rt. No. 2231 (30 Nov 2026) - Annexure-I (General)"),
                h("2027-10-09", "Vijaya Dasami", "festival", false, "AP G.O. Rt. No. 2231 (30 Nov 2026) - Annexure-I (General; 2nd Saturday)"),
                h("2027-10-29", "Deepavali", "festival", false, "AP G.O. Rt. No. 2231 (30 Nov 2026) - Annexure-I (General)"),
                h("2027-12-25", "Christmas", "festival", false, "AP G.O. Rt. No. 2231 (30 Nov 2026) - Annexure-I (General)"),

                // Annexure-II: 32 Optional Holidays
                h("2027-01-01", "New Year's Day", "optional", false, "AP G.O. Rt. No. 2231 (30 Nov 2026) - Annexure-II (Optional)"),
                h("2027-01-06", "Shab-e-Meraj", "optional", true, "AP G.O. Rt. No. 2231 (30 Nov 2026) - Annexure-II (Optional; subject to moon sighting)"),
                h("2027-01-24", "Shab-e-Barath", "optional", true, "AP G.O. Rt. No. 2231 (30 Nov 2026) - Annexure-II(A) (Optional; Sunday; subject to moon sighting)"),
                h("2027-02-11", "Sree Panchami", "optional", false, "AP G.O. Rt. No. 2231 (30 Nov 2026) - Annexure-II (Optional)"),
                h("2027-02-13", "Radha Sapthami", "optional", false, "AP G.O. Rt. No. 2231 (30 Nov 2026) - Annexure-II(A) (Optional; 2nd Saturday)"),
                h("2027-02-17", "Bheeshma Ekadasi", "optional", false, "AP G.O. Rt. No. 2231 (30 Nov 2026) - Annexure-II (Optional)"),
                h("2027-03-01", "Shahadat Hazrath Ali (R.A.)", "optional", true, "AP G.O. Rt. No. 2231 (30 Nov 2026) - Annexure-II (Optional; subject to moon sighting)"),
                h("2027-03-05", "Jamatul Veda", "optional", true, "AP G.O. Rt. No. 2231 (30 Nov 2026) - Annexure-II (Optional; subject to moon sighting)"),
                h("2027-03-07", "Shab-e-Qadr", "optional", true, "AP G.O. Rt. No. 2231 (30 Nov 2026) - Annexure-II(A) (Optional; Sunday; subject to moon sighting)"),
                h("2027-04-19", "Mahaveer Jayanthi", "optional", false, "AP G.O. Rt. No. 2231 (30 Nov 2026) - Annexure-II (Optional)"),
                h("2027-05-09", "Basava Jayanthi", "optional", false, "AP G.O. Rt. No. 2231 (30 Nov 2026) - Annexure-II(A) (Optional; Sunday)"),
                h("2027-05-11", "Sri Sankara Jayanthi", "optional", false, "AP G.O. Rt. No. 2231 (30 Nov 2026) - Annexure-II (Optional)"),
                h("2027-05-18", "Narasimha Jayanthi", "optional", false, "AP G.O. Rt. No. 2231 (30 Nov 2026) - Annexure-II (Optional)"),
                h("2027-05-20", "Buddha Purnima", "optional", false, "AP G.O. Rt. No. 2231 (30 Nov 2026) - Annexure-II (Optional)"),
                h("2027-05-25", "Eid-e-Gadeer (1448 Hijri)", "optional", true, "AP G.O. Rt. No. 2231 (30 Nov 2026) - Annexure-II (Optional; subject to moon sighting)"),
                h("2027-05-30", "Sri Hanuman Jayanthi", "optional", false, "AP G.O. Rt. No. 2231 (30 Nov 2026) - Annexure-II(A) (Optional; Sunday)"),
                h("2027-06-15", "9th Moharram (Shahadat Imam Hussain R.A.) (1449 Hijri)", "optional", true, "AP G.O. Rt. No. 2231 (30 Nov 2026) - Annexure-II (Optional; subject to moon sighting)"),
                h("2027-07-05", "Ratha Yathra", "optional", false, "AP G.O. Rt. No. 2231 (30 Nov 2026) - Annexure-II (Optional)"),
                h("2027-07-14", "Tholi Ekadasi", "optional", false, "AP G.O. Rt. No. 2231 (30 Nov 2026) - Annexure-II (Optional)"),
                h("2027-07-25", "Arbayeen (Chahallum)", "optional", true, "AP G.O. Rt. No. 2231 (30 Nov 2026) - Annexure-II(A) (Optional; Sunday; subject to moon sighting)"),
                h("2027-08-17", "Rakhi Pournami / Raksha Bandhan", "optional", false, "AP G.O. Rt. No. 2231 (30 Nov 2026) - Annexure-II (Optional)"),
                h("2027-09-13", "Yaz Dahum Shareef", "optional", true, "AP G.O. Rt. No. 2231 (30 Nov 2026) - Annexure-II (Optional; subject to moon sighting)"),
                h("2027-09-29", "Mahalaya Amavasya", "optional", false, "AP G.O. Rt. No. 2231 (30 Nov 2026) - Annexure-II (Optional)"),
                h("2027-10-08", "Maharnavami", "optional", false, "AP G.O. Rt. No. 2231 (30 Nov 2026) - Annexure-II (Optional)"),
                h("2027-10-15", "Hazrath Syed Mohammed Juvanpuri Mahdi-e-Ma'ood (AS)", "optional", true, "AP G.O. Rt. No. 2231 (30 Nov 2026) - Annexure-II (Optional; subject to moon sighting)"),
                h("2027-11-02", "Nagula Chavithi", "optional", false, "AP G.O. Rt. No. 2231 (30 Nov 2026) - Annexure-II (Optional)"),
                h("2027-11-13", "Karthika Pournami / Gurunanak Jayanthi", "optional", false, "AP G.O. Rt. No. 2231 (30 Nov 2026) - Annexure-II (Optional; 2nd Saturday)"),
                h("2027-12-04", "Subramanya Shasti", "optional", false, "AP G.O. Rt. No. 2231 (30 Nov 2026) - Annexure-II (Optional)"),
                h("2027-12-09", "Vaikunta Ekadasi", "optional", false, "AP G.O. Rt. No. 2231 (30 Nov 2026) - Annexure-II (Optional)"),
                h("2027-12-12", "Birthday of Hazrat Ali (R.A.)", "optional", true, "AP G.O. Rt. No. 2231 (30 Nov 2026) - Annexure-II(A) (Optional; Sunday; subject to moon sighting)"),
                h("2027-12-24", "Christmas Eve", "optional", false, "AP G.O. Rt. No. 2231 (30 Nov 2026) - Annexure-II (Optional)"),
                h("2027-12-26", "Boxing Day", "optional", false, "AP G.O. Rt. No. 2231 (30 Nov 2026) - Annexure-II(A) (Optional; Sunday)")
        );

        for (Holiday holiday : seed) {
            if (!holidayRepository.existsByRegionAndHolidayDateAndTitle(
                    holiday.getRegion(), holiday.getHolidayDate(), holiday.getTitle())) {
                holidayRepository.save(holiday);
            }
        }
    }

    private static Holiday h(String isoDate, String title, String category, boolean tentative, String source) {
        return new Holiday(YEAR, LocalDate.parse(isoDate), title, category, REGION, tentative, source);
    }
}
