CREATE TABLE "player_links" (
	"id" serial PRIMARY KEY NOT NULL,
	"college_player_id" integer NOT NULL,
	"nfl_player_id" integer NOT NULL,
	"method" text NOT NULL,
	"evidence" text NOT NULL,
	"ingest_run_id" integer,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "poll_snapshots" (
	"id" serial PRIMARY KEY NOT NULL,
	"league" text NOT NULL,
	"season" integer NOT NULL,
	"season_type" text NOT NULL,
	"week" integer NOT NULL,
	"poll" text NOT NULL,
	"team_id" integer NOT NULL,
	"rank" integer,
	"first_place_votes" integer,
	"points" integer,
	"release_hash" text NOT NULL,
	"ingest_run_id" integer NOT NULL,
	"captured_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "conferences" ADD COLUMN "abbr" text;--> statement-breakpoint
ALTER TABLE "conferences" ADD COLUMN "classification" text;--> statement-breakpoint
ALTER TABLE "games" ADD COLUMN "conference_game" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "games" ADD COLUMN "kickoff_tbd" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "games" ADD COLUMN "notes" text;--> statement-breakpoint
ALTER TABLE "players" ADD COLUMN "hometown" text;--> statement-breakpoint
ALTER TABLE "roster_snapshots" ADD COLUMN "class_year" integer;--> statement-breakpoint
ALTER TABLE "teams" ADD COLUMN "classification" text;--> statement-breakpoint
ALTER TABLE "teams" ADD COLUMN "city" text;--> statement-breakpoint
ALTER TABLE "teams" ADD COLUMN "state" text;--> statement-breakpoint
ALTER TABLE "teams" ADD COLUMN "venue_name" text;--> statement-breakpoint
ALTER TABLE "player_links" ADD CONSTRAINT "player_links_college_player_id_players_id_fk" FOREIGN KEY ("college_player_id") REFERENCES "public"."players"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "player_links" ADD CONSTRAINT "player_links_nfl_player_id_players_id_fk" FOREIGN KEY ("nfl_player_id") REFERENCES "public"."players"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "player_links" ADD CONSTRAINT "player_links_ingest_run_id_ingest_runs_id_fk" FOREIGN KEY ("ingest_run_id") REFERENCES "public"."ingest_runs"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "poll_snapshots" ADD CONSTRAINT "poll_snapshots_league_leagues_id_fk" FOREIGN KEY ("league") REFERENCES "public"."leagues"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "poll_snapshots" ADD CONSTRAINT "poll_snapshots_team_id_teams_id_fk" FOREIGN KEY ("team_id") REFERENCES "public"."teams"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "poll_snapshots" ADD CONSTRAINT "poll_snapshots_ingest_run_id_ingest_runs_id_fk" FOREIGN KEY ("ingest_run_id") REFERENCES "public"."ingest_runs"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "player_links_uq" ON "player_links" USING btree ("college_player_id","nfl_player_id");--> statement-breakpoint
CREATE INDEX "poll_snapshots_week_idx" ON "poll_snapshots" USING btree ("league","season","poll","week","captured_at");