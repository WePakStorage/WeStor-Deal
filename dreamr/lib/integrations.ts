/**
 * Future device integrations. None is implemented: each needs its own API access, OAuth
 * credentials and, for HealthKit / Health Connect, a native iOS or Android app.
 * The `device_connections` table and this list are the seam they will plug into.
 * Dreamr never shows device data that didn't come from a real, authorized connection.
 */
export const INTEGRATIONS = [
  { key: "apple_health", name: "Apple Health", note: "Needs a native iOS app (HealthKit isn't available on the web)." },
  { key: "health_connect", name: "Android Health Connect", note: "Needs a native Android app." },
  { key: "garmin", name: "Garmin", note: "Needs Garmin Health API approval and credentials." },
  { key: "whoop", name: "WHOOP", note: "Needs WHOOP developer API credentials." },
  { key: "oura", name: "Oura Ring", note: "Needs Oura API credentials." },
  { key: "fitbit", name: "Fitbit", note: "Needs Fitbit Web API credentials." },
  { key: "strava", name: "Strava", note: "Needs Strava API credentials." },
] as const;
