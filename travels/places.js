/* ==========================================================================
   Places on the Travels map.

   Add one { ... } block per place. Each needs:
     place    the name shown on the pin's card
     country  the country (the part of it the pin is in gets shaded)
     lat, lon where the pin goes. Easiest way to get them: right-click the
              spot in Google Maps; the first line of the menu is "lat, lon".
     status   "Visited" or "Studying". The list under the map groups places
              by this, in the order they appear here.
   Optional:
     region   a state or region, shown on the card, e.g. "Vermont"
     note     a few words about the place
     photos   pictures for the card. Put the image files in images/travels/
              and list them like the commented-out example below.
   ========================================================================== */

window.TRAVELS = [
  /* ---- Studying ---- */
  { place: "Barcelona",           country: "Spain",          lat: 41.3874, lon: 2.1686,   status: "Studying",
    note: "Studying abroad.",
    photos: [
      // { src: "images/travels/barcelona-1.jpg", caption: "Barceloneta at sunset" },
    ] },
  { place: "Charlottesville",     country: "United States",  lat: 38.0336, lon: -78.5080, status: "Studying", region: "Virginia",
    note: "The University of Virginia." },

  /* ---- Visited ---- */
  { place: "Edinburgh",           country: "United Kingdom", lat: 55.9533, lon: -3.1883,  status: "Visited" },
  { place: "Berlin",              country: "Germany",        lat: 52.5200, lon: 13.4050,  status: "Visited",
    note: "For EAGx Berlin." },
  { place: "Dublin",              country: "Ireland",        lat: 53.3498, lon: -6.2603,  status: "Visited" },
  { place: "Howth",               country: "Ireland",        lat: 53.3786, lon: -6.0657,  status: "Visited" },
  { place: "Paris",               country: "France",         lat: 48.8566, lon: 2.3522,   status: "Visited" },
  { place: "Tarragona",           country: "Spain",          lat: 41.1189, lon: 1.2445,   status: "Visited" },
  { place: "Münster",             country: "Germany",        lat: 51.9607, lon: 7.6261,   status: "Visited" },
  { place: "Amsterdam",           country: "Netherlands",    lat: 52.3676, lon: 4.9041,   status: "Visited" },
  { place: "Stratford-upon-Avon", country: "United Kingdom", lat: 52.1917, lon: -1.7073,  status: "Visited" },
  { place: "Montreal",            country: "Canada",         lat: 45.5019, lon: -73.5674, status: "Visited" },
  { place: "Washington, D.C.",    country: "United States",  lat: 38.9072, lon: -77.0369, status: "Visited" },
  { place: "New York City",       country: "United States",  lat: 40.7128, lon: -74.0060, status: "Visited", region: "New York" },
  { place: "Boston",              country: "United States",  lat: 42.3601, lon: -71.0589, status: "Visited", region: "Massachusetts" },
  { place: "Chicago",             country: "United States",  lat: 41.8781, lon: -87.6298, status: "Visited", region: "Illinois" },
  { place: "Rye",                 country: "United States",  lat: 43.0134, lon: -70.7709, status: "Visited", region: "New Hampshire" },
  { place: "Jay",                 country: "United States",  lat: 44.9470, lon: -72.4560, status: "Visited", region: "Vermont",
    note: "Skiing at Jay Peak." },
  { place: "West Dover",          country: "United States",  lat: 42.9395, lon: -72.8487, status: "Visited", region: "Vermont",
    note: "Skiing at Mount Snow." },
  { place: "Myrtle Beach",        country: "United States",  lat: 33.6891, lon: -78.8867, status: "Visited", region: "South Carolina" },
  { place: "Orlando",             country: "United States",  lat: 28.5384, lon: -81.3789, status: "Visited", region: "Florida" },
  { place: "The Bahamas",         country: "Bahamas",        lat: 25.0443, lon: -77.3504, status: "Visited" },
  { place: "Cinque Terre",        country: "Italy",          lat: 44.1270, lon: 9.7130,   status: "Visited" },
  { place: "Florence",            country: "Italy",          lat: 43.7696, lon: 11.2558,  status: "Visited" },
  { place: "Venice",              country: "Italy",          lat: 45.4408, lon: 12.3155,  status: "Visited" },
  { place: "Rome",                country: "Italy",          lat: 41.9028, lon: 12.4964,  status: "Visited" },
];
