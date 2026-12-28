-- Idempotent 2027 Andhra Pradesh (IN-AP) Holiday Seed Script
-- Source: Government of Andhra Pradesh, G.O. Rt. No. 2231 (GAD Political.B), dated 30 November 2026
--   - 23 General Holidays (Annexure-I)
--   - 32 Optional Holidays (Annexure-II; includes 8 falling on Sundays/Second Saturdays in Annexure-II(A))
--   - Note: All Sundays and Second Saturdays are closed for AP State Government offices.
--   - Islamic / moon-sighting dates are flagged is_tentative = TRUE.
-- Safe to re-run: uses ON CONFLICT (region, holiday_date, title) DO NOTHING.

INSERT INTO holidays (year, holiday_date, title, category, region, is_tentative, source)
VALUES
    -- ===== Annexure-I: 23 General Holidays (IN-AP, 2027) =====
    (2027, DATE '2027-01-14', 'Bhogi',                                                   'festival', 'IN-AP', FALSE, 'AP G.O. Rt. No. 2231 (30 Nov 2026) - Annexure-I (General)'),
    (2027, DATE '2027-01-15', 'Makara Sankranti',                                        'festival', 'IN-AP', FALSE, 'AP G.O. Rt. No. 2231 (30 Nov 2026) - Annexure-I (General)'),
    (2027, DATE '2027-01-16', 'Kanuma',                                                  'festival', 'IN-AP', FALSE, 'AP G.O. Rt. No. 2231 (30 Nov 2026) - Annexure-I (General)'),
    (2027, DATE '2027-01-26', 'Republic Day',                                            'national', 'IN-AP', FALSE, 'AP G.O. Rt. No. 2231 (30 Nov 2026) - Annexure-I (General)'),
    (2027, DATE '2027-03-06', 'Maha Sivaratri',                                          'festival', 'IN-AP', FALSE, 'AP G.O. Rt. No. 2231 (30 Nov 2026) - Annexure-I (General)'),
    (2027, DATE '2027-03-10', 'Eid-ul-Fitr (Ramzan)',                                    'festival', 'IN-AP', TRUE,  'AP G.O. Rt. No. 2231 (30 Nov 2026) - Annexure-I (General; subject to moon sighting)'),
    (2027, DATE '2027-03-22', 'Holi',                                                    'festival', 'IN-AP', FALSE, 'AP G.O. Rt. No. 2231 (30 Nov 2026) - Annexure-I (General)'),
    (2027, DATE '2027-03-26', 'Good Friday',                                             'festival', 'IN-AP', FALSE, 'AP G.O. Rt. No. 2231 (30 Nov 2026) - Annexure-I (General)'),
    (2027, DATE '2027-04-05', 'Babu Jagjivan Ram''s Birthday',                           'state',    'IN-AP', FALSE, 'AP G.O. Rt. No. 2231 (30 Nov 2026) - Annexure-I (General)'),
    (2027, DATE '2027-04-07', 'Ugadi',                                                   'state',    'IN-AP', FALSE, 'AP G.O. Rt. No. 2231 (30 Nov 2026) - Annexure-I (General)'),
    (2027, DATE '2027-04-14', 'Dr. B.R. Ambedkar''s Birthday',                           'state',    'IN-AP', FALSE, 'AP G.O. Rt. No. 2231 (30 Nov 2026) - Annexure-I (General)'),
    (2027, DATE '2027-04-15', 'Sri Rama Navami',                                         'festival', 'IN-AP', FALSE, 'AP G.O. Rt. No. 2231 (30 Nov 2026) - Annexure-I (General)'),
    (2027, DATE '2027-05-17', 'Eid-ul-Adha (Bakrid)',                                    'festival', 'IN-AP', TRUE,  'AP G.O. Rt. No. 2231 (30 Nov 2026) - Annexure-I (General; subject to moon sighting)'),
    (2027, DATE '2027-06-16', '10th Moharrum (Shahadat Imam Hussain R.A.)',              'festival', 'IN-AP', TRUE,  'AP G.O. Rt. No. 2231 (30 Nov 2026) - Annexure-I (General; subject to moon sighting)'),
    (2027, DATE '2027-08-13', 'Vara Lakshmi Vratham',                                    'festival', 'IN-AP', FALSE, 'AP G.O. Rt. No. 2231 (30 Nov 2026) - Annexure-I (General)'),
    (2027, DATE '2027-08-15', 'Independence Day / Milad-un-Nabi',                        'national', 'IN-AP', TRUE,  'AP G.O. Rt. No. 2231 (30 Nov 2026) - Annexure-I (General; Sunday; Milad-un-Nabi subject to moon sighting)'),
    (2027, DATE '2027-08-24', 'Sri Krishna Ashtami',                                     'festival', 'IN-AP', FALSE, 'AP G.O. Rt. No. 2231 (30 Nov 2026) - Annexure-I (General)'),
    (2027, DATE '2027-09-04', 'Vinayaka Chavithi',                                       'festival', 'IN-AP', FALSE, 'AP G.O. Rt. No. 2231 (30 Nov 2026) - Annexure-I (General)'),
    (2027, DATE '2027-10-02', 'Mahatma Gandhi Jayanthi',                                 'national', 'IN-AP', FALSE, 'AP G.O. Rt. No. 2231 (30 Nov 2026) - Annexure-I (General)'),
    (2027, DATE '2027-10-07', 'Durgashtami',                                             'festival', 'IN-AP', FALSE, 'AP G.O. Rt. No. 2231 (30 Nov 2026) - Annexure-I (General)'),
    (2027, DATE '2027-10-09', 'Vijaya Dasami',                                           'festival', 'IN-AP', FALSE, 'AP G.O. Rt. No. 2231 (30 Nov 2026) - Annexure-I (General; 2nd Saturday)'),
    (2027, DATE '2027-10-29', 'Deepavali',                                               'festival', 'IN-AP', FALSE, 'AP G.O. Rt. No. 2231 (30 Nov 2026) - Annexure-I (General)'),
    (2027, DATE '2027-12-25', 'Christmas',                                               'festival', 'IN-AP', FALSE, 'AP G.O. Rt. No. 2231 (30 Nov 2026) - Annexure-I (General)'),

    -- ===== Annexure-II: 32 Optional Holidays (IN-AP, 2027) =====
    (2027, DATE '2027-01-01', 'New Year''s Day',                                         'optional', 'IN-AP', FALSE, 'AP G.O. Rt. No. 2231 (30 Nov 2026) - Annexure-II (Optional)'),
    (2027, DATE '2027-01-06', 'Shab-e-Meraj',                                            'optional', 'IN-AP', TRUE,  'AP G.O. Rt. No. 2231 (30 Nov 2026) - Annexure-II (Optional; subject to moon sighting)'),
    (2027, DATE '2027-01-24', 'Shab-e-Barath',                                           'optional', 'IN-AP', TRUE,  'AP G.O. Rt. No. 2231 (30 Nov 2026) - Annexure-II(A) (Optional; Sunday; subject to moon sighting)'),
    (2027, DATE '2027-02-11', 'Sree Panchami',                                           'optional', 'IN-AP', FALSE, 'AP G.O. Rt. No. 2231 (30 Nov 2026) - Annexure-II (Optional)'),
    (2027, DATE '2027-02-13', 'Radha Sapthami',                                          'optional', 'IN-AP', FALSE, 'AP G.O. Rt. No. 2231 (30 Nov 2026) - Annexure-II(A) (Optional; 2nd Saturday)'),
    (2027, DATE '2027-02-17', 'Bheeshma Ekadasi',                                        'optional', 'IN-AP', FALSE, 'AP G.O. Rt. No. 2231 (30 Nov 2026) - Annexure-II (Optional)'),
    (2027, DATE '2027-03-01', 'Shahadat Hazrath Ali (R.A.)',                             'optional', 'IN-AP', TRUE,  'AP G.O. Rt. No. 2231 (30 Nov 2026) - Annexure-II (Optional; subject to moon sighting)'),
    (2027, DATE '2027-03-05', 'Jamatul Veda',                                            'optional', 'IN-AP', TRUE,  'AP G.O. Rt. No. 2231 (30 Nov 2026) - Annexure-II (Optional; subject to moon sighting)'),
    (2027, DATE '2027-03-07', 'Shab-e-Qadr',                                             'optional', 'IN-AP', TRUE,  'AP G.O. Rt. No. 2231 (30 Nov 2026) - Annexure-II(A) (Optional; Sunday; subject to moon sighting)'),
    (2027, DATE '2027-04-19', 'Mahaveer Jayanthi',                                       'optional', 'IN-AP', FALSE, 'AP G.O. Rt. No. 2231 (30 Nov 2026) - Annexure-II (Optional)'),
    (2027, DATE '2027-05-09', 'Basava Jayanthi',                                         'optional', 'IN-AP', FALSE, 'AP G.O. Rt. No. 2231 (30 Nov 2026) - Annexure-II(A) (Optional; Sunday)'),
    (2027, DATE '2027-05-11', 'Sri Sankara Jayanthi',                                    'optional', 'IN-AP', FALSE, 'AP G.O. Rt. No. 2231 (30 Nov 2026) - Annexure-II (Optional)'),
    (2027, DATE '2027-05-18', 'Narasimha Jayanthi',                                      'optional', 'IN-AP', FALSE, 'AP G.O. Rt. No. 2231 (30 Nov 2026) - Annexure-II (Optional)'),
    (2027, DATE '2027-05-20', 'Buddha Purnima',                                          'optional', 'IN-AP', FALSE, 'AP G.O. Rt. No. 2231 (30 Nov 2026) - Annexure-II (Optional)'),
    (2027, DATE '2027-05-25', 'Eid-e-Gadeer (1448 Hijri)',                               'optional', 'IN-AP', TRUE,  'AP G.O. Rt. No. 2231 (30 Nov 2026) - Annexure-II (Optional; subject to moon sighting)'),
    (2027, DATE '2027-05-30', 'Sri Hanuman Jayanthi',                                    'optional', 'IN-AP', FALSE, 'AP G.O. Rt. No. 2231 (30 Nov 2026) - Annexure-II(A) (Optional; Sunday)'),
    (2027, DATE '2027-06-15', '9th Moharram (Shahadat Imam Hussain R.A.) (1449 Hijri)',  'optional', 'IN-AP', TRUE,  'AP G.O. Rt. No. 2231 (30 Nov 2026) - Annexure-II (Optional; subject to moon sighting)'),
    (2027, DATE '2027-07-05', 'Ratha Yathra',                                            'optional', 'IN-AP', FALSE, 'AP G.O. Rt. No. 2231 (30 Nov 2026) - Annexure-II (Optional)'),
    (2027, DATE '2027-07-14', 'Tholi Ekadasi',                                           'optional', 'IN-AP', FALSE, 'AP G.O. Rt. No. 2231 (30 Nov 2026) - Annexure-II (Optional)'),
    (2027, DATE '2027-07-25', 'Arbayeen (Chahallum)',                                    'optional', 'IN-AP', TRUE,  'AP G.O. Rt. No. 2231 (30 Nov 2026) - Annexure-II(A) (Optional; Sunday; subject to moon sighting)'),
    (2027, DATE '2027-08-17', 'Rakhi Pournami / Raksha Bandhan',                         'optional', 'IN-AP', FALSE, 'AP G.O. Rt. No. 2231 (30 Nov 2026) - Annexure-II (Optional)'),
    (2027, DATE '2027-09-13', 'Yaz Dahum Shareef',                                       'optional', 'IN-AP', TRUE,  'AP G.O. Rt. No. 2231 (30 Nov 2026) - Annexure-II (Optional; subject to moon sighting)'),
    (2027, DATE '2027-09-29', 'Mahalaya Amavasya',                                       'optional', 'IN-AP', FALSE, 'AP G.O. Rt. No. 2231 (30 Nov 2026) - Annexure-II (Optional)'),
    (2027, DATE '2027-10-08', 'Maharnavami',                                             'optional', 'IN-AP', FALSE, 'AP G.O. Rt. No. 2231 (30 Nov 2026) - Annexure-II (Optional)'),
    (2027, DATE '2027-10-15', 'Hazrath Syed Mohammed Juvanpuri Mahdi-e-Ma''ood (AS)',    'optional', 'IN-AP', TRUE,  'AP G.O. Rt. No. 2231 (30 Nov 2026) - Annexure-II (Optional; subject to moon sighting)'),
    (2027, DATE '2027-11-02', 'Nagula Chavithi',                                         'optional', 'IN-AP', FALSE, 'AP G.O. Rt. No. 2231 (30 Nov 2026) - Annexure-II (Optional)'),
    (2027, DATE '2027-11-13', 'Karthika Pournami / Gurunanak Jayanthi',                  'optional', 'IN-AP', FALSE, 'AP G.O. Rt. No. 2231 (30 Nov 2026) - Annexure-II (Optional; 2nd Saturday)'),
    (2027, DATE '2027-12-04', 'Subramanya Shasti',                                       'optional', 'IN-AP', FALSE, 'AP G.O. Rt. No. 2231 (30 Nov 2026) - Annexure-II (Optional)'),
    (2027, DATE '2027-12-09', 'Vaikunta Ekadasi',                                        'optional', 'IN-AP', FALSE, 'AP G.O. Rt. No. 2231 (30 Nov 2026) - Annexure-II (Optional)'),
    (2027, DATE '2027-12-12', 'Birthday of Hazrat Ali (R.A.)',                           'optional', 'IN-AP', TRUE,  'AP G.O. Rt. No. 2231 (30 Nov 2026) - Annexure-II(A) (Optional; Sunday; subject to moon sighting)'),
    (2027, DATE '2027-12-24', 'Christmas Eve',                                           'optional', 'IN-AP', FALSE, 'AP G.O. Rt. No. 2231 (30 Nov 2026) - Annexure-II (Optional)'),
    (2027, DATE '2027-12-26', 'Boxing Day',                                              'optional', 'IN-AP', FALSE, 'AP G.O. Rt. No. 2231 (30 Nov 2026) - Annexure-II(A) (Optional; Sunday)')
ON CONFLICT (region, holiday_date, title) DO NOTHING;
