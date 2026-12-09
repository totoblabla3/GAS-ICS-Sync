# GAS-ICS-Sync

## Hardened Yandex → Google configuration (this fork)

Use a fresh standalone Apps Script project and copy **all** upstream .gs files from this fork, plus its appsscript.json manifest (enable manifest display in Project Settings). Enable the advanced Calendar service if necessary. Do not follow the original upstream copy link below: it contains the unmodified script.

1. Create a dedicated, unshared secondary Google calendar and copy its Calendar ID from settings.
2. In Apps Script Project Settings → Script properties, add `YANDEX_ICS_URL` (direct secret HTTPS iCal export URL from Yandex) and `TARGET_CALENDAR_ID` (the dedicated calendar ID). In `Code.gs`, the `sourceCalendars` array refers to these **property names**, not their actual values. To synchronize more calendars, add their properties and one mapping per pair, for example:

   ```javascript
   var sourceCalendars = [
     ["YANDEX_ICS_URL", "TARGET_CALENDAR_ID"],
     ["PERSONAL_ICS_URL", "PERSONAL_CALENDAR_ID"]
   ];
   ```

   Existing single-calendar settings continue to work without changes. Multiple sources can share a target if their event UIDs are distinct; for independently managed feeds, separate target calendars are recommended. Never put actual secret URLs in the array.
3. Run `startSync` manually, review the consent scopes and execution log, and check titles/time zones and recurring events in the test calendar.
4. Run `install` only after successful testing; the default interval is 15 minutes. No deployment is required. `uninstall` removes sync triggers.

### Event processing order

Each sync downloads the full feed and checks all parsed events. Existing unchanged events are skipped by digest; new and changed events are written. Processing is prioritized independently for each destination: ongoing events, potentially active recurring series and events in the next seven days (soonest first), events from the preceding seven days (newest first), other future events (soonest first), then older history (newest first). Recurring masters with an old DTSTART and an unbounded or not-yet-ended RRULE, or a future RDATE, are prioritized conservatively; COUNT-limited series are not expanded to determine whether they have ended. Recurrence exceptions continue to be applied after their parent events, as in the upstream implementation. This changes ordering, not the set of imported events or the polling frequency.

Never commit the secret URL, share this project with untrusted users, or copy real calendar data into issue reports. Rotate any previously exposed secret. Confirm your organization permits transferring event metadata to Google.

Changes: HTTPS certificate verification enabled, redirects disabled, source host restricted to Yandex Calendar, no automatic external update checks, no Tasks or mail permissions, owned-calendar event scopes, explicit secondary calendar ID, lock to prevent overlapping sync, sanitized fetch/API errors, private destination events, no attendee/organizer copying or invitation notifications, no reminders. Event title, timing, recurrence, busy/free status, plain-text description (with clickable web URLs), location, source URL and HTTP(S) CONFERENCE links are retained. External conference links are added to the event description without creating Google Meet conferences or contacting the conference provider. Duplicate conference URLs already present in the description are not appended. Telephone-only conference URIs are not copied from the CONFERENCE field. Existing synced events are refreshed on the next sync because the event digest version changed. Automatic deletion is disabled by default; cancelled/removed events may remain until manually removed. Existing native Google events are not deduplicated. The destination calendar must remain unshared: private visibility alone is not a full access-control boundary.

This is a targeted hardening change, not a full security audit. Live Apps Script execution, recurrence behavior, clickable link rendering in Google Calendar and Yandex redirect behavior have not been verified. The details mapping has been tested with synthetic event properties. If fetch returns 3xx, obtain the direct HTTPS iCal URL rather than disabling TLS or redirect restrictions.

---


### ⚠️⚠️ This project is looking for contributors and people to help answer questions! Please message @developers on the Discord! ⚠️⚠️

This is a standalone script (that consists of multiple files). The purpose is to sync ics/ical calendars to Google Calendar. Google Calendar *can* already do this, but updates only happen once every 12 or even 24 hrs. This script can be run much more frequently.

[If you want to use this, please copy the script from here](https://script.google.com/d/1BOk8MDLbLaHh6SwG1M1tsgNXjkcC-79LE0QoipRuTDxbO3fMVvqoROQD/edit?newcopy=true)

**To make a copy in the new Google Apps Script interface:**
1. Go to the project overview icon on the left (looks like this: ⓘ)
2. Click the "copy" icon on the top right (looks like two files on top of each other)

**NOTE:** If too many people are accessing the file at the same time, Google may lock you out. You can follow these instructions to set up the script: https://github.com/derekantrican/GAS-ICS-Sync/wiki/Setting-up-the-script-manually

---------------

### Questions? Comments? Anything else?
[Join the Discord!](https://discord.gg/DRBpb4k)

![Discord](https://img.shields.io/discord/612735135120490496)

----------------

### Contributing

If you would like to contribute to this repository, please fork the repository, make your changes, and start a pull request. If your pull request is approved, I will add you as a contributer directly to the repository


**If you would like to fund an issue, you can do that through here: https://issuehunt.io/repos/136078981/**
