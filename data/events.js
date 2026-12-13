/* ============================================================================
   EVENTS  |  data/events.js
   ----------------------------------------------------------------------------
   Every event in the calendar on the Events page comes from this list.
   The "Upcoming events" list under the calendar is built from it too, and
   past events drop off that list on their own.

   TO ADD AN EVENT: copy the example block below (from { to },), paste it
   inside the square brackets, remove the two slashes at the start of each
   line, and fill it in. Keep the quote marks and the comma at the end.

     date         "YYYY-MM-DD", e.g. "2027-01-20" for 20 January 2027
     start, end   24-hour times, e.g. "18:00". Leave as "" if not known yet.
     title        The event name.
     type         One word or two, e.g. "Speakers", "Networking",
                  "Insight Day", "Workshop", "Social".
     location     Where it is, e.g. "OC1.05, Oculus".
     description  One or two sentences.
     link         Optional sign-up or ticket link. Leave as "" if none.

   Order doesn't matter: the calendar sorts events by date.
   ============================================================================ */

window.WAIS_EVENTS = [

  // {
  //   date: "2027-01-20",
  //   start: "18:00",
  //   end: "19:30",
  //   title: "Launch night",
  //   type: "Networking",
  //   location: "Venue to be announced",
  //   description: "Meet the committee and find out what we have planned for Term 2.",
  //   link: ""
  // },

];
