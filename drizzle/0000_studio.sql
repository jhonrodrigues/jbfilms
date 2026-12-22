CREATE TABLE studio_state(owner TEXT PRIMARY KEY, data TEXT NOT NULL, version INTEGER NOT NULL);
--> statement-breakpoint
CREATE TABLE studio_config(owner TEXT PRIMARY KEY, encrypted TEXT NOT NULL, salt TEXT NOT NULL, password_hash TEXT NOT NULL, revision TEXT NOT NULL, daily_limit INTEGER NOT NULL);
--> statement-breakpoint
CREATE TABLE studio_jobs(id TEXT PRIMARY KEY, owner TEXT NOT NULL, project TEXT NOT NULL, target TEXT NOT NULL, kind TEXT NOT NULL, label TEXT NOT NULL, body TEXT NOT NULL, credits REAL NOT NULL, revision TEXT NOT NULL, created INTEGER NOT NULL, approved INTEGER, state TEXT NOT NULL, task TEXT, result TEXT, actual REAL, archived INTEGER NOT NULL DEFAULT 0, attempts INTEGER NOT NULL DEFAULT 0);
--> statement-breakpoint
CREATE INDEX studio_jobs_lookup ON studio_jobs(owner,project,target,created);
--> statement-breakpoint
CREATE INDEX studio_jobs_spend ON studio_jobs(owner,approved);
