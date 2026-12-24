/* ==========================================================================
   Bike trips on the Travels map.

   The routes themselves come from Strava (travels/rides.js, generated; the
   "id" here must match one there). Everything you'd want to change is here:
     title    the trip's name
     kind     a short label, e.g. "Bikepacking"
     note     a few words about the trip
     days     one { } per day, in order. Each can have a note and photos.
     photos   pictures for the whole trip
   Photos go in images/travels/ and look like:
     { src: "images/travels/btbw-1.jpg", caption: "Camp, night one" }
   Add  at: [lat, lon]  to a photo to also pin it on the route, e.g.
     { src: "images/travels/btbw-2.jpg", caption: "Summit", at: [42.86, -72.10] }
   (right-click the spot in Google Maps to get "lat, lon").
   ========================================================================== */

window.TRIPS = [
  {
    id: "btbw",
    title: "2023",
    kind: "Bikepacking & camping",
    note: "A four-day loop through Massachusetts, New Hampshire and Vermont.",
    days: [
      { note: "", photos: [] },
      { note: "", photos: [] },
      { note: "", photos: [] },
      { note: "", photos: [] }
    ],
    photos: []
  },
  {
    id: "trip2024",
    title: "2024",
    kind: "Bikepacking & camping",
    note: "Three days through Connecticut and the Berkshires. We planned a loop, but the first day got rained out, so it ended up shorter.",
    days: [
      { note: "", photos: [] },
      { note: "", photos: [] },
      { note: "", photos: [] }
    ],
    photos: []
  }
];
