/*
*=========================================
*       INSTALLATION INSTRUCTIONS
*=========================================
*
* 1) Make a copy:
*      New Interface: Go to the project overview icon on the left (looks like this: ⓘ), then click the "copy" icon on the top right (looks like two files on top of each other)
*      Old Interface: Click in the menu "File" > "Make a copy..." and make a copy to your Google Drive
* 2) Settings: Change lines 24-50 to be the settings that you want to use
* 3) Install:
*      New Interface: Make sure your toolbar says "install" to the right of "Debug", then click "Run"
*      Old Interface: Click "Run" > "Run function" > "install"
* 4) Authorize: You will be prompted to authorize the program and will need to click "Advanced" > "Go to GAS-ICS-Sync (unsafe)"
*      - For steps to follow in authorization, see this video: https://youtu.be/_5k10maGtek?t=1m22s
*      - To learn more about the permissions requested by the script visit https://github.com/derekantrican/GAS-ICS-Sync/wiki/Understanding-Permissions-in-GAS%E2%80%90ICS%E2%80%90Sync
* 5) You can also run "startSync" if you want to sync only once (New Interface: change the dropdown to the right of "Debug" from "install" to "startSync")
*
* **To stop the Script from running click in the menu "Run" > "Run function" > "uninstall" (New Interface: change the dropdown to the right of "Debug" from "install" to "uninstall")
*
*=========================================
*               SETTINGS
*=========================================
*/

// Calendar mappings: each row contains [iCal URL property name, Google Calendar ID property name].
// Add a new row for each Yandex calendar you want to synchronize.
// Configure the actual values in Apps Script → Project Settings → Script properties:
//   YANDEX_ICS_URL     — secret direct iCal export URL (not the HTML/embed URL).
//   TARGET_CALENDAR_ID — ID of an existing secondary Google calendar you own,
//                        found in its settings under "Integrate calendar" → "Calendar ID".
// Additional calendars: create additional properties with unique names, for example
//   PERSONAL_ICS_URL and PERSONAL_CALENDAR_ID, and uncomment/add the corresponding row.
// Multiple sources may point to the same target, but their event UIDs must not collide.
// Do not put actual secret URLs into this array or commit them to source control.
var sourceCalendars = [
  ["YANDEX_ICS_URL", "TARGET_CALENDAR_ID"]
  // ,["PERSONAL_ICS_URL", "PERSONAL_CALENDAR_ID"]
];

function loadSourceConfiguration() {
  return resolveSourceConfiguration(sourceCalendars, PropertiesService.getScriptProperties());
}

function resolveSourceConfiguration(mappings, props) {
  if (!Array.isArray(mappings) || mappings.length === 0) {
    throw new Error("Configure at least one sourceCalendars mapping.");
  }
  var seen = new Set();
  return mappings.map(function(mapping, index) {
    var row = index + 1;
    if (!Array.isArray(mapping) || mapping.length !== 2 ||
        mapping.some(function(key) { return typeof key !== "string" || !key.trim(); })) {
      throw new Error("Invalid sourceCalendars mapping at row " + row + ".");
    }
    var url = (props.getProperty(mapping[0]) || "").trim();
    var target = (props.getProperty(mapping[1]) || "").trim();
    if (!/^https:\/\/calendar(?:\.360)?\.yandex\.ru\//i.test(url)) {
      throw new Error("Missing or invalid direct HTTPS Yandex iCal URL at mapping row " + row + ".");
    }
    if (!target || target.toLowerCase() === "primary") {
      throw new Error("Missing or invalid secondary calendar ID at mapping row " + row + ".");
    }
    var pair = JSON.stringify([url, target]);
    if (seen.has(pair)) {
      throw new Error("Duplicate source/target pair at mapping row " + row + ".");
    }
    seen.add(pair);
    return [url, target];
  });
}

var howFrequent = 15;                     // What interval (minutes) to run this script on to check for new events.  Any integer can be used, but will be rounded up to 5, 10, 15, 30 or to the nearest hour after that.. 60, 120, etc. 1440 (24 hours) is the maximum value.  Anything above that will be replaced with 1440.
var addEventsToCalendar = true;           // If you turn this to "false", you can check the log (View > Logs) to make sure your events are being read correctly before turning this on
var modifyExistingEvents = true;          // If you turn this to "false", any event in the feed that was modified after being added to the calendar will not update
var removeEventsFromCalendar = false;      // If you turn this to "true", any event created by the script that is not found in the feed will be removed.
var removePastEventsFromCalendar = false;  // If you turn this to "false", any event that is in the past will not be removed.
var addAlerts = "no";                    // Whether to add the ics/ical alerts as notifications on the Google Calendar events or revert to the calendar's default reminders ("yes", "no", "default").
var addOrganizerToTitle = false;          // Whether to prefix the event name with the event organiser for further clarity
var descriptionAsTitles = false;          // Whether to use the ics/ical descriptions as titles (true) or to use the normal titles as titles (false)
var addCalToTitle = false;                // Whether to add the source calendar to title
var addAttendees = false;                 // Whether to add the attendee list. If true, duplicate events will be automatically added to the attendees' calendar.
var defaultAllDayReminder = -1;           // Default reminder for all day events in minutes before the day of the event (-1 = no reminder, the value has to be between 0 and 40320)
                                          // See https://github.com/derekantrican/GAS-ICS-Sync/issues/75 for why this is neccessary.
var overrideVisibility = "private";              // Changes the visibility of the event ("default", "public", "private", "confidential"). Anything else will revert to the class value of the ICAL event.
var addTasks = false;

var emailSummary = false;                 // Will email you when an event is added/modified/removed to your calendar
var email = "";                           // OPTIONAL: If "emailSummary" is set to true or you want to receive update notifications, you will need to provide your email address
var customEmailSubject = "";              // OPTIONAL: If you want to change the email subject, provide a custom one here. Default: "GAS-ICS-Sync Execution Summary"
var dateFormat = "YYYY-MM-DD"             // date format in the email summary (e.g. "YYYY-MM-DD", "DD.MM.YYYY", "MM/DD/YYYY". separators are ".", "-" and "/")

/*
*=========================================
*           ABOUT THE AUTHOR
*=========================================
*
* This program was created by Derek Antrican
*
* If you would like to see other programs Derek has made, you can check out
* his website: derekantrican.com or his github: https://github.com/derekantrican
*
*=========================================
*            BUGS/FEATURES
*=========================================
*
* Please report any issues at https://github.com/derekantrican/GAS-ICS-Sync/issues
*
*=========================================
*           $$ DONATIONS $$
*=========================================
*
* If you would like to donate and support the project,
* you can do that here: https://www.paypal.me/jonasg0b1011001
*
*=========================================
*             CONTRIBUTORS
*=========================================
* Andrew Brothers
* Github: https://github.com/agentd00nut
* Twitter: @abrothers656
*
* Joel Balmer
* Github: https://github.com/JoelBalmer
*
* Blackwind
* Github: https://github.com/blackwind
*
* Jonas Geissler
* Github: https://github.com/jonas0b1011001
*/


//=====================================================================================================
//!!!!!!!!!!!!!!!! DO NOT EDIT BELOW HERE UNLESS YOU REALLY KNOW WHAT YOU'RE DOING !!!!!!!!!!!!!!!!!!!!
//=====================================================================================================

var defaultMaxRetries = 10; // Maximum number of retries for api functions (with exponential backoff)

function install() {
  // Delete any already existing triggers so we don't create excessive triggers
  deleteAllTriggers();

  // Schedule sync routine to explicitly repeat and schedule the initial sync
  var adjustedMinutes = getValidTriggerFrequency(howFrequent);
  if (adjustedMinutes >= 60) {
    ScriptApp.newTrigger("startSync")
      .timeBased()
      .everyHours(adjustedMinutes / 60)
      .create();
  } else {
    ScriptApp.newTrigger("startSync")
      .timeBased()
      .everyMinutes(adjustedMinutes)
      .create();
  }
  ScriptApp.newTrigger("startSync").timeBased().after(1000).create();

  // No external update checks.
}

function uninstall(){
  deleteAllTriggers();
}

// Per-calendar global variables (must be reset before processing each new calendar!)
var calendarEvents = [];
var calendarEventsIds = [];
var icsEventsIds = [];
var calendarEventsMD5s = [];
var recurringEvents = [];
var targetCalendarId;
var targetCalendarName;

// Per-session global variables (must NOT be reset before processing each new calendar!)
var addedEvents = [];
var modifiedEvents = [];
var removedEvents = [];

// Syncing logic can set this to true to cause the Google Apps Script "Executions" dashboard to report failure
var reportOverallFailure = false;

var syncStage = "initialization";

function safeSyncError(error) {
  var message = String(error && error.message || error || "");
  var name = String(error && error.name || "");
  // Only return fixed diagnostic labels, never raw exception text or stack.
  if (/\bICAL is not defined\b/i.test(message)) return "ICAL_MISSING: check ical.js.gs";
  if (/\bfilters is not defined\b/i.test(message)) return "FILTERS_MISSING: check filters.gs";
  if (/\btzidreplace is not defined\b/i.test(message)) return "TIMEZONE_MAP_MISSING: check tzid.gs";
  if (/updateTimezones is not a function/i.test(message)) return "ICAL_VERSION_MISMATCH: use ical.js.gs from this fork";
  if (/invalid ical body/i.test(message)) return "ICS_UNBALANCED_COMPONENT";
  if (/invalid parameters|missing parameter value|empty parameter name|no matching double quote/i.test(message)) return "ICS_INVALID_PROPERTY_PARAMETERS";
  if (/invalid date-time value|invalid date value|could not extract integer|invalid time value|invalid date/i.test(message)) return "ICS_INVALID_DATE_OR_TIME";
  if (/invalid duration/i.test(message)) return "ICS_INVALID_DURATION";
  if (/invalid frequency|invalid byday|invalid wkst|malformed values|invalid byyearday|no possible occurrences/i.test(message)) return "ICS_INVALID_RECURRENCE";
  if (/timezone must be|invalid time zone|invalid timezone/i.test(message)) return "ICS_INVALID_TIMEZONE";
  if (/insufficient|permission|not authorized|forbidden|authorization/i.test(message)) return "AUTHORIZATION_OR_PERMISSION";
  if (/quota|rate limit|too many|limit exceeded/i.test(message)) return "API_LIMIT";
  if (/^Configure |^Missing or invalid |^Duplicate source\/target pair|^Invalid sourceCalendars mapping/i.test(message)) return "CONFIGURATION_INVALID";
  if (/^Source feed unavailable/i.test(message)) return "SOURCE_UNAVAILABLE";
  if (/^Target must be/i.test(message)) return "TARGET_INVALID";
  if (/ParserError/i.test(name)) return "ICS_PARSER_ERROR";
  if (name === "ReferenceError") return "REFERENCE_ERROR";
  if (name === "TypeError") return "TYPE_ERROR";
  if (name === "RangeError") return "RANGE_ERROR";
  if (name === "SyntaxError") return "SYNTAX_ERROR";
  return "UNCLASSIFIED_ERROR";
}

function startSync(){
  var lock = LockService.getScriptLock();
  if (!lock.tryLock(1000)) {
    Logger.log("Another sync is running.");
    return;
  }
  try {
    runSync();
  } catch (e) {
    // External/API exceptions can contain private data or source URLs.
    throw new Error("Sync failed at " + syncStage + ": " + safeSyncError(e));
  } finally {
    lock.releaseLock();
  }
}

function runSync(){
  syncStage = "configuration";
  var resolvedCalendars = condenseCalendarMap(loadSourceConfiguration());
  syncStage = "dependency check";
  if (typeof ICAL === "undefined") throw new ReferenceError("ICAL is not defined");
  if (typeof filters === "undefined") throw new ReferenceError("filters is not defined");
  if (typeof tzidreplace === "undefined") throw new ReferenceError("tzidreplace is not defined");
  if (!ICAL.helpers || typeof ICAL.helpers.updateTimezones !== "function") {
    throw new TypeError("ICAL.helpers.updateTimezones is not a function");
  }
  for (var calendar of resolvedCalendars){
    //------------------------ Reset globals ------------------------
    calendarEvents = [];
    calendarEventsIds = [];
    icsEventsIds = [];
    calendarEventsMD5s = [];
    recurringEvents = [];

    targetCalendarName = calendar[0];
    var sourceCalendarURLs = calendar[1];
    var vevents;

    //------------------------ Fetch URL items ------------------------
    syncStage = "source fetch";
    var responses = fetchSourceCalendars(sourceCalendarURLs);
    if (responses.length !== sourceCalendarURLs.length) {
      throw new Error("Source feed unavailable; no changes made for this target.");
    }
    Logger.log("Syncing " + responses.length + " source feed(s).");

    //------------------------ Get target calendar information------------------------
    syncStage = "target verification";
    var targetCalendar = setupTargetCalendar(targetCalendarName);
    targetCalendarId = targetCalendar.id;
    Logger.log("Target calendar verified.");

    //------------------------ Parse existing events --------------------------
    if(addEventsToCalendar || modifyExistingEvents || removeEventsFromCalendar){
      syncStage = "existing event lookup";
      var eventList =
        callWithBackoff(function(){
            return Calendar.Events.list(targetCalendarId, {showDeleted: false, privateExtendedProperty: "fromGAS=true", maxResults: 2500});
        }, defaultMaxRetries);
      calendarEvents = [].concat(calendarEvents, eventList.items || []);
      //loop until we received all events
      while(typeof eventList.nextPageToken !== 'undefined'){
        eventList = callWithBackoff(function(){
          return Calendar.Events.list(targetCalendarId, {showDeleted: false, privateExtendedProperty: "fromGAS=true", maxResults: 2500, pageToken: eventList.nextPageToken});
        }, defaultMaxRetries);

        if (eventList != null)
          calendarEvents = [].concat(calendarEvents, eventList.items || []);
      }
      Logger.log("Fetched " + calendarEvents.length + " existing managed events.");
      for (var i = 0; i < calendarEvents.length; i++){
        if (calendarEvents[i].extendedProperties != null){
          calendarEventsIds[i] = calendarEvents[i].extendedProperties.private["rec-id"] || calendarEvents[i].extendedProperties.private["id"];
          calendarEventsMD5s[i] = calendarEvents[i].extendedProperties.private["MD5"];
        }
      }

      //------------------------ Parse ical events --------------------------
      syncStage = "iCal parsing";
      vevents = parseResponses(responses, icsEventsIds);
      Logger.log("Parsed " + vevents.length + " events from ical sources");
    }

    //------------------------ Process ical events ------------------------
    if (addEventsToCalendar || modifyExistingEvents){
      Logger.log("Processing " + vevents.length + " events");
      syncStage = "calendar timezone lookup";
      var calendarTz =
        callWithBackoff(function(){
          return Calendar.Settings.get("timezone").value;
        }, defaultMaxRetries);

      syncStage = "event prioritization";
      vevents = prioritizeEvents(vevents, Date.now() / 1000);
      Logger.log("Prioritized current and upcoming events before historical events.");
      syncStage = "event processing";
      vevents.forEach(function(e, index){
        syncStage = "event processing #" + (index + 1);
        processEvent(e, calendarTz);
      });

      Logger.log("Done processing events");
    }

    //------------------------ Remove old events from calendar ------------------------
    if(removeEventsFromCalendar){
      Logger.log("Checking " + calendarEvents.length + " events for removal");
      syncStage = "event cleanup";
      processEventCleanup();
      Logger.log("Done checking events for removal");
    }


    //------------------------ Add Recurring Event Instances ------------------------
    Logger.log("Processing " + recurringEvents.length + " Recurrence Instances!");
    syncStage = "recurrence processing";
    for (var recEvent of recurringEvents){
      processEventInstance(recEvent);
    }
  }

  Logger.log("Sync finished!");


  if (reportOverallFailure) {
    // Cause the Google Apps Script "Executions" dashboard to show a failure
    // (the message text does not seem to be logged anywhere)
    throw new Error('The sync operation produced errors. See log for details.');
  }
}