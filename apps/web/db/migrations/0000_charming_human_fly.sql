CREATE TABLE "coaches" (
	"id" serial PRIMARY KEY NOT NULL,
	"league" text NOT NULL,
	"full_name" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "conferences" (
	"id" serial PRIMARY KEY NOT NULL,
	"league" text NOT NULL,
	"name" text NOT NULL,
	"kind" text NOT NULL,
	"parent_id" integer
);
--> statement-breakpoint
CREATE TABLE "data_sources" (
	"key" text PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"homepage" text NOT NULL,
	"license_note" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "game_external_ids" (
	"provider" text NOT NULL,
	"external_id" text NOT NULL,
	"game_id" integer NOT NULL,
	CONSTRAINT "game_external_ids_provider_external_id_pk" PRIMARY KEY("provider","external_id")
);
--> statement-breakpoint
CREATE TABLE "game_snapshots" (
	"id" serial PRIMARY KEY NOT NULL,
	"game_id" integer NOT NULL,
	"status" text NOT NULL,
	"home_score" integer,
	"away_score" integer,
	"kickoff_at" timestamp with time zone,
	"hash" text NOT NULL,
	"ingest_run_id" integer NOT NULL,
	"captured_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "games" (
	"id" serial PRIMARY KEY NOT NULL,
	"league" text NOT NULL,
	"slug" text NOT NULL,
	"season" integer NOT NULL,
	"game_type" text NOT NULL,
	"week" integer NOT NULL,
	"kickoff_at" timestamp with time zone,
	"home_team_id" integer NOT NULL,
	"away_team_id" integer NOT NULL,
	"neutral_site" boolean DEFAULT false NOT NULL,
	"division_game" boolean DEFAULT false NOT NULL,
	"venue_name" text,
	"roof" text,
	"surface" text,
	"status" text NOT NULL,
	"home_score" integer,
	"away_score" integer,
	"overtime" boolean,
	"home_coach" text,
	"away_coach" text,
	"home_qb_player_id" integer,
	"away_qb_player_id" integer,
	"home_qb_name" text,
	"away_qb_name" text,
	"temp_f" integer,
	"wind_mph" integer,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "ingest_runs" (
	"id" serial PRIMARY KEY NOT NULL,
	"source_key" text NOT NULL,
	"dataset" text NOT NULL,
	"source_url" text NOT NULL,
	"status" text NOT NULL,
	"content_hash" text,
	"rows_read" integer DEFAULT 0 NOT NULL,
	"rows_rejected" integer DEFAULT 0 NOT NULL,
	"rows_written" integer DEFAULT 0 NOT NULL,
	"error" text,
	"warnings" text,
	"started_at" timestamp with time zone DEFAULT now() NOT NULL,
	"finished_at" timestamp with time zone
);
--> statement-breakpoint
CREATE TABLE "leagues" (
	"id" text PRIMARY KEY NOT NULL,
	"name" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "odds_snapshots" (
	"id" serial PRIMARY KEY NOT NULL,
	"game_id" integer NOT NULL,
	"source_key" text NOT NULL,
	"spread_line" real,
	"total_line" real,
	"home_moneyline" integer,
	"away_moneyline" integer,
	"home_spread_odds" integer,
	"away_spread_odds" integer,
	"over_odds" integer,
	"under_odds" integer,
	"hash" text NOT NULL,
	"ingest_run_id" integer NOT NULL,
	"captured_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "player_external_ids" (
	"provider" text NOT NULL,
	"external_id" text NOT NULL,
	"player_id" integer NOT NULL,
	CONSTRAINT "player_external_ids_provider_external_id_pk" PRIMARY KEY("provider","external_id")
);
--> statement-breakpoint
CREATE TABLE "players" (
	"id" serial PRIMARY KEY NOT NULL,
	"league" text NOT NULL,
	"full_name" text NOT NULL,
	"first_name" text,
	"last_name" text,
	"position" text,
	"birth_date" date,
	"height_in" integer,
	"weight_lb" integer,
	"college" text,
	"rookie_season" integer,
	"draft_year" integer,
	"draft_round" integer,
	"draft_pick" integer,
	"draft_team_abbr" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "roster_snapshots" (
	"id" serial PRIMARY KEY NOT NULL,
	"player_id" integer NOT NULL,
	"team_id" integer NOT NULL,
	"season" integer NOT NULL,
	"week" integer NOT NULL,
	"game_type" text NOT NULL,
	"position" text,
	"depth_chart_position" text,
	"jersey_number" integer,
	"status" text,
	"status_detail" text,
	"ingest_run_id" integer NOT NULL,
	"captured_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "team_coach_seasons" (
	"team_id" integer NOT NULL,
	"season" integer NOT NULL,
	"coach_id" integer NOT NULL,
	"role" text NOT NULL,
	"last_seen_game_id" integer,
	"ingest_run_id" integer,
	CONSTRAINT "team_coach_seasons_team_id_season_coach_id_role_pk" PRIMARY KEY("team_id","season","coach_id","role")
);
--> statement-breakpoint
CREATE TABLE "team_external_ids" (
	"provider" text NOT NULL,
	"external_id" text NOT NULL,
	"team_id" integer NOT NULL,
	CONSTRAINT "team_external_ids_provider_external_id_pk" PRIMARY KEY("provider","external_id")
);
--> statement-breakpoint
CREATE TABLE "teams" (
	"id" serial PRIMARY KEY NOT NULL,
	"league" text NOT NULL,
	"abbr" text NOT NULL,
	"name" text NOT NULL,
	"nickname" text,
	"division_id" integer,
	"color_primary" text,
	"color_secondary" text,
	"active" boolean DEFAULT true NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "coaches" ADD CONSTRAINT "coaches_league_leagues_id_fk" FOREIGN KEY ("league") REFERENCES "public"."leagues"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "conferences" ADD CONSTRAINT "conferences_league_leagues_id_fk" FOREIGN KEY ("league") REFERENCES "public"."leagues"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "game_external_ids" ADD CONSTRAINT "game_external_ids_game_id_games_id_fk" FOREIGN KEY ("game_id") REFERENCES "public"."games"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "game_snapshots" ADD CONSTRAINT "game_snapshots_game_id_games_id_fk" FOREIGN KEY ("game_id") REFERENCES "public"."games"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "game_snapshots" ADD CONSTRAINT "game_snapshots_ingest_run_id_ingest_runs_id_fk" FOREIGN KEY ("ingest_run_id") REFERENCES "public"."ingest_runs"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "games" ADD CONSTRAINT "games_league_leagues_id_fk" FOREIGN KEY ("league") REFERENCES "public"."leagues"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "games" ADD CONSTRAINT "games_home_team_id_teams_id_fk" FOREIGN KEY ("home_team_id") REFERENCES "public"."teams"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "games" ADD CONSTRAINT "games_away_team_id_teams_id_fk" FOREIGN KEY ("away_team_id") REFERENCES "public"."teams"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "games" ADD CONSTRAINT "games_home_qb_player_id_players_id_fk" FOREIGN KEY ("home_qb_player_id") REFERENCES "public"."players"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "games" ADD CONSTRAINT "games_away_qb_player_id_players_id_fk" FOREIGN KEY ("away_qb_player_id") REFERENCES "public"."players"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "ingest_runs" ADD CONSTRAINT "ingest_runs_source_key_data_sources_key_fk" FOREIGN KEY ("source_key") REFERENCES "public"."data_sources"("key") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "odds_snapshots" ADD CONSTRAINT "odds_snapshots_game_id_games_id_fk" FOREIGN KEY ("game_id") REFERENCES "public"."games"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "odds_snapshots" ADD CONSTRAINT "odds_snapshots_source_key_data_sources_key_fk" FOREIGN KEY ("source_key") REFERENCES "public"."data_sources"("key") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "odds_snapshots" ADD CONSTRAINT "odds_snapshots_ingest_run_id_ingest_runs_id_fk" FOREIGN KEY ("ingest_run_id") REFERENCES "public"."ingest_runs"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "player_external_ids" ADD CONSTRAINT "player_external_ids_player_id_players_id_fk" FOREIGN KEY ("player_id") REFERENCES "public"."players"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "players" ADD CONSTRAINT "players_league_leagues_id_fk" FOREIGN KEY ("league") REFERENCES "public"."leagues"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "roster_snapshots" ADD CONSTRAINT "roster_snapshots_player_id_players_id_fk" FOREIGN KEY ("player_id") REFERENCES "public"."players"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "roster_snapshots" ADD CONSTRAINT "roster_snapshots_team_id_teams_id_fk" FOREIGN KEY ("team_id") REFERENCES "public"."teams"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "roster_snapshots" ADD CONSTRAINT "roster_snapshots_ingest_run_id_ingest_runs_id_fk" FOREIGN KEY ("ingest_run_id") REFERENCES "public"."ingest_runs"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "team_coach_seasons" ADD CONSTRAINT "team_coach_seasons_team_id_teams_id_fk" FOREIGN KEY ("team_id") REFERENCES "public"."teams"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "team_coach_seasons" ADD CONSTRAINT "team_coach_seasons_coach_id_coaches_id_fk" FOREIGN KEY ("coach_id") REFERENCES "public"."coaches"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "team_coach_seasons" ADD CONSTRAINT "team_coach_seasons_ingest_run_id_ingest_runs_id_fk" FOREIGN KEY ("ingest_run_id") REFERENCES "public"."ingest_runs"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "team_external_ids" ADD CONSTRAINT "team_external_ids_team_id_teams_id_fk" FOREIGN KEY ("team_id") REFERENCES "public"."teams"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "teams" ADD CONSTRAINT "teams_league_leagues_id_fk" FOREIGN KEY ("league") REFERENCES "public"."leagues"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "teams" ADD CONSTRAINT "teams_division_id_conferences_id_fk" FOREIGN KEY ("division_id") REFERENCES "public"."conferences"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "coaches_league_name_uq" ON "coaches" USING btree ("league","full_name");--> statement-breakpoint
CREATE UNIQUE INDEX "conferences_league_name_uq" ON "conferences" USING btree ("league","name");--> statement-breakpoint
CREATE INDEX "game_snapshots_game_idx" ON "game_snapshots" USING btree ("game_id","captured_at");--> statement-breakpoint
CREATE UNIQUE INDEX "games_league_slug_uq" ON "games" USING btree ("league","slug");--> statement-breakpoint
CREATE INDEX "games_season_week_idx" ON "games" USING btree ("league","season","week");--> statement-breakpoint
CREATE INDEX "games_kickoff_idx" ON "games" USING btree ("kickoff_at");--> statement-breakpoint
CREATE INDEX "ingest_runs_dataset_idx" ON "ingest_runs" USING btree ("source_key","dataset","started_at");--> statement-breakpoint
CREATE INDEX "odds_snapshots_game_idx" ON "odds_snapshots" USING btree ("game_id","captured_at");--> statement-breakpoint
CREATE INDEX "player_external_ids_player_idx" ON "player_external_ids" USING btree ("player_id");--> statement-breakpoint
CREATE INDEX "players_name_idx" ON "players" USING btree ("league","last_name","first_name");--> statement-breakpoint
CREATE INDEX "roster_snapshots_player_idx" ON "roster_snapshots" USING btree ("player_id","season","captured_at");--> statement-breakpoint
CREATE INDEX "roster_snapshots_team_idx" ON "roster_snapshots" USING btree ("team_id","season","week");--> statement-breakpoint
CREATE UNIQUE INDEX "teams_league_abbr_uq" ON "teams" USING btree ("league","abbr");