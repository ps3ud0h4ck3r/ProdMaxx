-- Devices that asked for notifications. endpoint, p256dh and auth come from the browser.
CREATE TABLE push_devices (
  owner TEXT NOT NULL CHECK (owner <> ''),
  endpoint TEXT NOT NULL CHECK (endpoint LIKE 'http%'),
  p256dh TEXT NOT NULL,
  auth TEXT NOT NULL,
  PRIMARY KEY (owner, endpoint)
);
-- The one key pair that proves notifications come from this planner. The Worker makes it on first use.
CREATE TABLE push_key (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  public TEXT NOT NULL,
  private TEXT NOT NULL CHECK (json_valid(private))
);
-- What was sent, so nothing is sent twice. day and minute are the person's local time.
CREATE TABLE nudges_sent (
  owner TEXT NOT NULL,
  day TEXT NOT NULL CHECK (day LIKE '____-__-__'),
  topic TEXT NOT NULL,
  minute INTEGER NOT NULL CHECK (minute BETWEEN 0 AND 1439),
  PRIMARY KEY (owner, day, topic, minute)
);
