# Project: All-in-One College Football & NFL Analytics Platform

> Product specification for the full Fourth Down Intelligence platform, as
> written by the project owner. The landing page in `/landing` is the first
> deliverable. The platform described below is a separate, later effort and has
> not been built yet.

## 1. Project Overview

Build a modern, full-stack football analytics and news platform covering both the NFL and NCAA College Football.

The goal is to create a centralized destination where users can follow everything happening in football, including:

- Up-to-date NFL and college football news.
- Player statistics, performance trends, injuries, and roster changes.
- Team and organization news, transactions, coaching changes, and developments.
- Betting odds, lines, spreads, totals, and possible game outcomes.
- Player props and statistical projections.
- Fantasy football statistics, projected points, and performance trends.
- Fantasy waiver-wire activity, including players being picked up and dropped.
- Explanations and supporting articles behind player projections and changing expectations.

The platform should combine the functionality of a sports news outlet, fantasy football analytics platform, and football betting research tool.

The website should be data-driven. Do not rely on hardcoded statistics, manually maintained news, or placeholder information.

## 2. Core Development Principles

Act as a senior full-stack software engineer working alongside a software architect.

Before implementing anything:

1. Evaluate the existing repository and architecture.
2. Identify the best technology stack based on the existing codebase.
3. Research available football APIs and their limitations.
4. Create a clear implementation plan.
5. Identify data relationships between players, teams, games, betting markets, fantasy statistics, and news articles.
6. Build the platform in logical, testable stages.

Prioritize:
- Data accuracy.
- Reliable API integrations.
- Fast page loading.
- Responsive design.
- Maintainable architecture.
- Strong error handling.
- Clear data attribution and timestamps.
- Security and scalability.

Never fabricate statistics, betting odds, news, injuries, or player projections.

If data is unavailable, clearly communicate that rather than displaying misleading information.

---

# 3. Main Website Sections

## A. Homepage / Football Dashboard

Create a central dashboard that gives users an overview of everything happening in football.

Include:

**Live Football**
- Live NFL games.
- Live college football games.
- Current scores.
- Game clocks and quarters.
- Game status.
- Important in-game statistics.

**Upcoming Games**
- Today's games.
- Upcoming NFL matchups.
- Upcoming college football matchups.
- Game schedules.
- Team records.
- Matchup comparisons.
- Betting lines when available.

**Trending News**
- Latest NFL news.
- Latest college football news.
- Player injuries.
- Trades and transactions.
- Coaching changes.
- Recruiting and transfer portal news.
- Team and organizational developments.

**Trending Players**
- Players with increasing fantasy projections.
- Players experiencing declining projections.
- Players with significant changes in fantasy ownership.
- Players receiving increased playing time.
- Players returning from injury.
- Players generating significant news coverage.

**Trending Fantasy Players**
- Most added players.
- Most dropped players.
- Highest projected point increases.
- Biggest projected point decreases.
- Players outperforming expectations.

Allow users to filter the dashboard between NFL, college football, or all football.

## B. NFL Section

Create a dedicated NFL experience.

Include:
- NFL news feed.
- Team standings.
- Division standings.
- Conference standings.
- Team schedules.
- Upcoming matchups.
- Live scores.
- Player statistics.
- Team statistics.
- Injury reports.
- Transactions.
- Depth charts.
- Coaching changes.
- Roster changes.

Each NFL team should have its own profile page containing:
- Team information.
- Current roster.
- Coaching staff.
- Recent news.
- Team statistics.
- Upcoming games.
- Recent performance.
- Betting trends.
- Fantasy-relevant players.

Each player should have an individual profile.

## C. College Football Section

Create a dedicated NCAA football experience.

Include:
- FBS and FCS coverage where supported by available APIs.
- AP and Coaches Poll rankings.
- College Football Playoff rankings.
- Conference standings.
- Team schedules.
- Live scores.
- Recruiting developments.
- Transfer portal activity.
- Coaching changes.
- Player injuries.
- Draft prospects.
- NIL and organizational news when reliable sources are available.

Each college team should have a profile page containing:
- Team roster.
- Coaching staff.
- Conference.
- Rankings.
- Team statistics.
- Schedule.
- Recent news.
- Recruiting and transfer activity.
- NFL draft prospects.

Each college player should have an individual profile.

Connect college players to their NFL profiles when they enter the league, allowing users to follow their career progression.

---

# 4. Football Betting & Game Analytics

Create a dedicated betting research section for both NFL and college football.

The objective is to help users understand potential game outcomes through statistics, historical performance, matchup analysis, and available sportsbook odds.

### Game Betting Dashboard

For each matchup, display:

- Moneyline.
- Point spread.
- Over/under.
- Opening lines.
- Current lines.
- Line movement.
- Available sportsbook comparisons.
- Historical head-to-head results.
- Team offensive and defensive statistics.
- Recent team performance.
- Home and away performance.
- Injury impacts.

### Betting Markets

Support available markets such as:

- Moneyline.
- Point spreads.
- Game totals.
- First-half lines.
- Team totals.
- Player passing yards.
- Player rushing yards.
- Player receiving yards.
- Player receptions.
- Player touchdowns.
- Other available player props.

### Game Outcome Projections

Develop a statistical prediction engine that estimates:

- Probability of each team winning.
- Expected final score.
- Expected scoring margin.
- Expected total points.
- Probability of covering the spread.
- Probability of going over or under the total.

Use relevant historical and current data, including:
- Offensive and defensive efficiency.
- Recent performance.
- Strength of schedule.
- Home-field advantage.
- Injuries and player availability.
- Weather when relevant.
- Matchup-specific statistics.

Display the model's estimated probability alongside the sportsbook's implied probability.

Clearly distinguish model predictions from actual sportsbook odds.

### Betting Analysis

For every potential betting opportunity, show:

- Market odds.
- Implied probability.
- Model probability.
- Estimated expected value.
- Relevant statistical evidence.
- Factors that could invalidate the projection.
- Last updated timestamp.

Never describe a bet as guaranteed or risk-free.

Do not automatically place bets. This platform is for research and analysis.

---

# 5. Fantasy Football Analytics

This should be one of the most important features of the platform.

Build a comprehensive fantasy football player analytics section.

### Player Fantasy Profiles

For every supported player, display:

- Fantasy points per game.
- Total fantasy points.
- Projected fantasy points.
- Previous game performance.
- Season averages.
- Weekly performance history.
- Target share.
- Snap percentage.
- Carries.
- Targets.
- Receptions.
- Receiving yards.
- Rushing yards.
- Passing yards.
- Touchdowns.
- Red-zone opportunities.
- Expected fantasy points.
- Actual fantasy points.
- Performance compared to projections.

Support different fantasy scoring formats:

- Standard.
- Half-PPR.
- Full-PPR.
- Custom scoring when possible.

Support position-specific statistics for:
- QB.
- RB.
- WR.
- TE.
- K.
- DST.

### Fantasy Projection Engine

Build a projection system that estimates future fantasy points.

Use factors such as:

- Recent player performance.
- Season averages.
- Snap count.
- Expected playing time.
- Target share.
- Touch opportunities.
- Opponent defensive rankings.
- Defensive performance against the player's position.
- Injury status.
- Teammate injuries.
- Offensive scheme.
- Weather conditions.
- Historical matchup data.
- Red-zone usage.
- Recent role changes.

Show users how the projection was calculated.

For example:

Player: Running Back X

- Projected fantasy points: 17.8
- Previous projection: 14.2
- Projection increase: +3.6
- Recent workload: Increased.
- Expected carries: 18.
- Opponent run defense: Below average.
- Teammate injury: Increased opportunity.

Link relevant news articles and statistical sources that explain the projection change.

Every projection should have a timestamp and a clear explanation of the assumptions behind it.

### Player Trends

Create a trending player page showing:

- Biggest projection increases.
- Biggest projection decreases.
- Players exceeding expectations.
- Players underperforming.
- Players receiving more opportunities.
- Players losing opportunities.
- Players with increasing snap counts.
- Players with declining snap counts.

Allow users to compare players side by side.

### Waiver Wire / Player Movement

Create a section that tracks players being picked up and dropped.

Display:

- Most added players.
- Most dropped players.
- Ownership percentage.
- Ownership percentage changes.
- Roster percentage changes.
- Waiver priority trends where available.
- Recent fantasy performance.
- Upcoming matchup.
- Projected fantasy points.
- Projection changes.

Allow users to filter by:
- Position.
- NFL team.
- Fantasy points.
- Ownership change.
- Projected points.
- Week.

IMPORTANT: Connect to fantasy platforms or data providers when possible. Do not pretend to have access to actual user-level waiver transactions if the API only provides aggregate ownership changes.

Clearly distinguish between actual transaction data, ownership trends, and estimated popularity.

### Fantasy News Connections

Whenever a player's projection or fantasy value changes significantly, show relevant news and explanations.

Examples:

- Running back receives increased workload following teammate injury.
- Wide receiver becomes a bigger part of the passing offense.
- Quarterback loses a starting receiver.
- Tight end sees increased red-zone usage.
- Player's snap percentage decreases.
- Coaching staff announces a change in offensive role.

Link directly to the original reporting whenever possible.

---

# 6. Player News & Intelligence

Build a centralized player news system.

Every player profile should include a news feed containing:

- Injury reports.
- Practice participation.
- Injury recovery updates.
- Trades.
- Contract news.
- Suspensions.
- Depth chart changes.
- Coaching comments.
- Performance analysis.
- Fantasy implications.
- Recruiting developments for college players.
- NFL draft updates.

Build a news relationship system that connects:

Article → Player → Team → Game → Fantasy Projection.

For example, when an article reports that a starting running back is injured:

1. Identify the player.
2. Identify the player's NFL team.
3. Identify relevant backup running backs.
4. Find fantasy-relevant players affected by the news.
5. Check for changes in projections.
6. Display the relevant articles alongside the projection changes.

Use AI to summarize articles and explain their football and fantasy implications.

Always preserve the original article link, publisher, publication time, and source attribution.

AI-generated summaries must not be presented as direct quotes or original reporting.

---

# 7. News Aggregation Engine

Create a continuously updated news feed.

News categories:

- NFL.
- College football.
- Injuries.
- Trades.
- Free agency.
- Coaching.
- Recruiting.
- Transfer portal.
- Fantasy football.
- Betting analysis.
- NFL draft.
- Team-specific news.
- Player-specific news.

Sources should include reputable sports publishers and official team and league sources.

Potential publishers include:
- ESPN.
- NFL.com.
- CBS Sports.
- FOX Sports.
- The Athletic.
- Yahoo Sports.
- NBC Sports.
- Official NFL team websites.
- Official college athletic websites.

Use available APIs, RSS feeds, and permitted integrations.

Do not scrape websites in violation of their terms or copyright restrictions.

Implement:
- Duplicate article detection.
- Article categorization.
- Player identification.
- Team identification.
- News relevance scoring.
- Publication timestamps.
- Source attribution.
- Search and filtering.

---

# 8. Data Sources & API Integrations

Research and integrate the best available APIs.

Do not assume every API provides every feature. Verify documentation, licensing, pricing, rate limits, coverage, and commercial-use restrictions before committing to an integration.

Potential integrations:

### Sports Scores, Schedules & Statistics

- ESPN APIs and available data endpoints.
- SportsDataIO.
- Sportradar.
- CollegeFootballData API.
- NFL data from licensed providers.
- ESPN scoreboard and statistics endpoints where permitted.

### Betting Odds

- The Odds API.
- SportsDataIO odds feeds.
- Sportradar odds products.
- Other licensed sportsbook data providers.

Retrieve:
- Current odds.
- Historical odds when available.
- Line movement.
- Market comparisons.
- Player props where supported.

### Fantasy Football

- Sleeper API.
- ESPN Fantasy integrations where permitted.
- Yahoo Fantasy integrations where permitted.
- FantasyPros data where licensed.
- SportsDataIO fantasy projections.
- Other available fantasy data providers.

Retrieve available information about:
- Player ownership.
- Roster percentages.
- Player statistics.
- Weekly projections.
- Player additions and drops.
- League activity when authorized.

### News

- NewsAPI or other licensed news APIs.
- RSS feeds from supported sports publishers.
- Official NFL and college football news sources.
- Available publisher APIs.

### Weather

Use a weather API to retrieve game-location forecasts when relevant to game and player projections.

### API Integration Requirements

Create a centralized API integration layer.

Each integration should include:
- Authentication.
- Environment-variable configuration.
- Rate-limit handling.
- Retry logic.
- Error handling.
- Data validation.
- Response normalization.
- Caching.
- Logging.
- Monitoring.

Never expose API keys or credentials in frontend code.

---

# 9. Data Architecture

Create a normalized database that supports relationships between all major entities.

Core entities should include:

- Users.
- Players.
- Teams.
- Organizations.
- Coaches.
- Games.
- Seasons.
- Conferences.
- Player statistics.
- Team statistics.
- Injuries.
- Transactions.
- News articles.
- Betting markets.
- Historical odds.
- Betting projections.
- Fantasy projections.
- Fantasy ownership trends.
- Player performance history.
- Projection explanations.
- Data source records.

Maintain historical snapshots of statistics, odds, projections, and ownership changes.

This is important because users should be able to see how a player's value or a betting line changed over time.

Do not overwrite historical information when new data arrives.

---

# 10. User Experience & Design

Build a professional sports analytics interface.

Design inspiration:
- ESPN.
- Sleeper.
- The Score.
- PFF.
- Action Network.
- FantasyPros.

Use a modern, dark-first interface with a clean, information-dense layout.

The site should feel like a professional football analytics terminal without becoming cluttered.

Navigation:

1. Home
2. NFL
3. College Football
4. Live Scores
5. Betting Analytics
6. Fantasy Football
7. Player Rankings
8. News
9. My Watchlist

Include:
- Global player search.
- Team search.
- Filters.
- Sortable statistical tables.
- Interactive player charts.
- Historical trend graphs.
- Player comparison tools.
- Responsive mobile design.
- Customizable watchlists.
- Saved players and teams.

Make important information accessible without requiring users to open multiple pages.

---

# 11. AI-Powered Analysis

Integrate an AI analysis layer to help users understand football data.

AI should be able to:

- Summarize breaking news.
- Explain why a player's fantasy projection changed.
- Explain how injuries affect a team's depth chart.
- Compare players.
- Analyze upcoming matchups.
- Explain betting line movements.
- Identify statistical trends.
- Explain why a player is gaining or losing fantasy value.
- Summarize team performance.
- Identify discrepancies between model projections and sportsbook markets.

AI must use retrieved, current data rather than inventing information.

Every factual explanation should reference the underlying statistics, data sources, or news articles.

When data is missing or uncertain, the AI should explicitly communicate that uncertainty.

---

# 12. Search & Discovery

Implement a global search feature.

Users should be able to search for:
- NFL players.
- College players.
- NFL teams.
- College teams.
- Coaches.
- Games.
- News articles.
- Fantasy rankings.

Player searches should return a comprehensive player overview with links to statistics, fantasy projections, recent news, and historical performance.

---

# 13. Testing & Quality Assurance

The platform must be tested thoroughly.

Implement tests for:

- API integrations.
- Data normalization.
- Player identification.
- Team identification.
- Fantasy calculations.
- Projection calculations.
- Betting probability calculations.
- Historical data storage.
- News categorization.
- Error handling.
- Authentication.
- Responsive layouts.

Pay particular attention to:
- Incorrect player-to-team associations.
- Duplicate news.
- Stale odds.
- Incorrect game schedules.
- Missing player statistics.
- Incorrect fantasy scoring calculations.
- Projections based on outdated injury information.
- College-to-NFL player identity mapping.

Never silently fall back to fabricated data when an API fails.

---

# 14. Development Execution Plan

Build the platform in stages.

### Phase 1 — Foundation
- Set up the application architecture.
- Build the database.
- Establish API integrations.
- Implement NFL and college football schedules.
- Implement teams, players, and game pages.
- Create the main dashboard.

### Phase 2 — Live Data & News
- Live scores.
- Team statistics.
- Player statistics.
- News aggregation.
- Player news feeds.
- Injury tracking.
- Transactions and roster updates.

### Phase 3 — Fantasy Analytics
- Fantasy statistics.
- Weekly projections.
- Player trends.
- Ownership changes.
- Adds and drops.
- Player comparison.
- Projection explanations.

### Phase 4 — Betting Analytics
- Sportsbook odds integrations.
- Historical line tracking.
- Player props.
- Game predictions.
- Expected value calculations.
- Matchup analysis.

### Phase 5 — AI Intelligence
- AI-powered news summaries.
- Fantasy projection explanations.
- Matchup analysis.
- Player trend explanations.
- Contextual football research assistant.

### Phase 6 — Refinement
- Performance optimization.
- UI refinement.
- Security review.
- API reliability.
- Full testing.
- Production deployment.

---

# 15. Final Expectations

Do not stop after creating a visually appealing frontend.

The objective is a functional football intelligence platform backed by real data.

Every major feature should be connected to actual data sources.

For each feature:
1. Identify the data required.
2. Identify the API providing that data.
3. Implement the integration.
4. Normalize and store the data.
5. Display it in the frontend.
6. Handle missing and outdated information.
7. Test the complete workflow.

Prioritize a working end-to-end implementation over building dozens of disconnected features.

Keep the architecture modular so new leagues, data providers, fantasy platforms, and analytics features can be added later.

Before finishing, provide:
- A summary of implemented features.
- APIs integrated.
- API limitations.
- Features requiring paid API subscriptions.
- Database schema.
- Environment variables required.
- Tests performed.
- Known limitations.
- Recommended next steps.

The finished product should become a centralized destination for everything happening in NFL and college football, with particular emphasis on player analytics, fantasy football intelligence, and statistical betting research.
