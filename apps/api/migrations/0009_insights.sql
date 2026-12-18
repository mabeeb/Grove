-- Item 7: one row per finished day (Nigeria time) and measure, built from users and `events`, so the
-- staff dashboards never read the whole history. `people` is how many different people are behind it.
CREATE TABLE IF NOT EXISTS daily_stats (
    date TEXT NOT NULL,
    metric TEXT NOT NULL,
    value INTEGER NOT NULL,
    people INTEGER NOT NULL,
    built_at INTEGER NOT NULL,
    PRIMARY KEY (date, metric)
);
