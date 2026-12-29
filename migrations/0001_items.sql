-- One row per planner item. v is the item as JSON, or NULL once it is deleted, so other devices learn of the deletion.
-- rev goes up by one with every change an owner makes. Devices ask for everything after the last rev they saw.
CREATE TABLE items (
  owner TEXT NOT NULL CHECK (owner <> ''),
  id TEXT NOT NULL CHECK (id <> ''),
  v TEXT CHECK (v IS NULL OR json_valid(v)),
  rev INTEGER NOT NULL CHECK (rev > 0),
  PRIMARY KEY (owner, id)
);
CREATE UNIQUE INDEX items_by_rev ON items (owner, rev);
