# WhatsApp notifications setup

Jab tak ye setup nahi hota, patients ko **email** jaata hai (agar email setup hai). Setup ke baad WhatsApp jaata hai.

## Kab message jaata hai

| Event | Template |
|---|---|
| Booking confirm (app, reception cash/online, special booking) | `hms_booking_confirmed` |
| Queue mein patient pehle 3 mein aa gaya | `hms_turn_soon` |
| Appointment cancel (doctor, leave, auto-cancel, patient) | `hms_appointment_cancelled` |
| Lab report ready | `hms_lab_report_ready` |
| Follow-up date se ek din pehle (subah 9 baje ke baad) | `hms_follow_up_reminder` |

## Steps

1. https://developers.facebook.com par app banao, usmein **WhatsApp** product add karo.
2. WhatsApp Manager mein apna business number jodo. Wahan se **Phone number ID** copy karo.
3. System User banake **permanent access token** banao (`whatsapp_business_messaging` permission ke saath).
4. WhatsApp Manager > Message templates mein ye 5 templates banao (category: **Utility**, language: **English**).
   Naam aur `{{1}}`, `{{2}}` ka order bilkul yahi rakhna:

   - `hms_booking_confirmed`
     > Hello {{1}}, your appointment with {{2}} on {{3}} is confirmed ({{4}}). - CityCare Hospital
   - `hms_turn_soon`
     > Hello {{1}}, your turn with {{2}} is coming up ({{3}}). Patients ahead of you: {{4}}. Please reach the OPD.
   - `hms_appointment_cancelled`
     > Hello {{1}}, your appointment with {{2}} on {{3}} has been cancelled. {{4}}
   - `hms_lab_report_ready`
     > Hello {{1}}, your {{2}} report is ready. You can view and download it from your CityCare account.
   - `hms_follow_up_reminder`
     > Hello {{1}}, this is a reminder from CityCare Hospital: {{2}} asked you to come back for a follow-up on {{3}}. Please book your visit from your account.

5. Templates approve hone ke baad `server/.env` mein ye 3 lines daalo aur server restart karo:

```
WHATSAPP_TOKEN=yahan_access_token
WHATSAPP_PHONE_NUMBER_ID=yahan_phone_number_id
WHATSAPP_TEMPLATE_LANG=en
```

Patient ka phone number profile mein 10 digit (jaise 9876543210) hona chahiye. Message fail ho to server log mein `WhatsApp ... failed` dikhega, booking par koi asar nahi padta.

Test mode mein Meta sirf un numbers par message bhejta hai jo aapne "To" list mein add kiye hain.
