// * Soft one

// import {
//   Fixture,
//   Home,
//   Overall,
//   Away,
//   Result,
//   Leagues,
// } from "../models/virtualModel.js";
// import { calculateDrawProbabilityDC } from "../features.js";
// import connect from "../../database.js";

// const norm = (s = "") =>
//   s
//     .toLowerCase()
//     .normalize("NFD")
//     .replace(/[\u0300-\u036f]/g, "") // remove accents
//     .replace(/[^a-z0-9]+/gi, " ")
//     .trim();

// async function processData() {
//   // connecting to database
//   await connect();

//   // 1) Load everything once (faster & consistent)
//   const [fixtures, overalls, homes, aways, leagues] = await Promise.all([
//     Fixture.find().lean(),
//     Overall.find().lean(),
//     Home.find().lean(),
//     Away.find().lean(),
//     Leagues.find().lean(),
//   ]);

//   const OMAP = new Map(overalls.map((t) => [norm(t.team), t]));
//   const HMAP = new Map(homes.map((t) => [norm(t.team), t]));
//   const AMAP = new Map(aways.map((t) => [norm(t.team), t]));

//   // 2) Iterate fixtures with softer rules
//   const tasks = fixtures.map((game) => {
//     if (!game?.home || !game?.away) return null;

//     const keyH = norm(game.home);
//     const keyA = norm(game.away);

//     const HO = OMAP.get(keyH);
//     const AO = OMAP.get(keyA);
//     if (!HO || !AO) return null;

//     // Split rows (fallback to overall if missing)
//     const HT = HMAP.get(keyH) ?? HO;
//     const AT = AMAP.get(keyA) ?? AO; // <-- fixed (Away map)

//     // -------- loosened minimums --------
//     const MIN_SEASON_GAMES = 3; // was 3
//     const hasEnoughData =
//       (HO.totalGames ?? 0) >= MIN_SEASON_GAMES &&
//       (AO.totalGames ?? 0) >= MIN_SEASON_GAMES;
//     if (!hasEnoughData) return null;

//     const h = HT;
//     const a = AT;

//     // ---------- Softer heuristic scoring ----------
//     let score = 0;

//     // Looser xG/xGA bands
//     if ((h.expectedGoals ?? 99) <= 1.4) score += 0.5;
//     if ((a.expectedGoals ?? 99) <= 1.4) score += 0.5;
//     if ((h.expectedConcededGoals ?? 99) <= 1.4) score += 0.4; // was 1.5
//     if ((a.expectedConcededGoals ?? 99) <= 1.4) score += 0.4;

//     // Draw tendency (lower bars, tiered, softer)
//     const hDrawPct = h.matchesDrawed ?? HO.matchesDrawed ?? 0;
//     const aDrawPct = a.matchesDrawed ?? AO.matchesDrawed ?? 0;
//     if (hDrawPct >= 15) score += 0.45; // was 18
//     if (aDrawPct >= 15) score += 0.45;
//     if (hDrawPct >= 22) score += 0.25; // bonus, was 25
//     if (aDrawPct >= 22) score += 0.25;

//     // Rank gap: wider window
//     const gap = Math.abs((HO.rank ?? 99) - (AO.rank ?? 99));
//     if (gap <= 14) score += 0.45; // was 22
//     if (gap <= 8) score += 0.3; // was 12

//     // Attack balance: wider
//     const attDelta = Math.abs((h.expectedGoals ?? 0) - (a.expectedGoals ?? 0));
//     if (attDelta <= 0.9) score += 0.35; // was 0.75
//     if (attDelta <= 0.5) score += 0.25; // was 0.35

//     // Slight bonus if not extreme table ends (softer bounds)
//     const homeOk = (HO.rank ?? 0) >= 1 && (HO.rank ?? 0) <= 22; // was 2..20
//     const awayOk = (AO.rank ?? 0) >= 1 && (AO.rank ?? 0) <= 22;
//     if (homeOk) score += 0.15;
//     if (awayOk) score += 0.15;

//     // Keep thresholds (softer)
//     const SCORE_KEEP_THRESHOLD = 1.0; // was 1.0
//     const PROB_KEEP_THRESHOLD = 0.2; // was 0.24

//     // Packages for the model
//     const homePkg = {
//       team: HO.team,
//       overall: HO,
//       home: HT === HO ? undefined : HT,
//     };
//     const awayPkg = {
//       team: AO.team,
//       overall: AO,
//       away: AT === AO ? undefined : AT,
//     };

//     const prob = calculateDrawProbabilityDC(homePkg, awayPkg, game.date, {
//       leagueAvgGoalsForPerTeam: leagues.find((item) => item.league === h.league)
//         .leagueAvgGoalsForPerTeam,
//       leagueAvgGoalsAgainstPerTeam: leagues.find(
//         (item) => item.league === h.league
//       ).leagueAvgGoalsAgainstPerTeam,
//       priorStrengthK: 10,
//       homeAdvFactor: 1.03,
//       rho: 0.06,
//       K: 10,
//     });

//     const probFrac = (prob?.drawPercentage ?? 0) / 100;

//     if (score >= SCORE_KEEP_THRESHOLD || probFrac >= PROB_KEEP_THRESHOLD) {
//       return {
//         ...prob,
//         league: HO.league,
//         fixture: { date: game.date, home: game.home, away: game.away },
//         debug: {
//           score: Number(score.toFixed(2)),
//           prob: Number(probFrac.toFixed(4)),
//           gap,
//           hDrawPct,
//           aDrawPct,
//           attDelta: Number(attDelta.toFixed(2)),
//           usedSplit: { homeUsedSplit: HT !== HO, awayUsedSplit: AT !== AO },
//         },
//       };
//     }

//     return null;
//   });

//   const results = tasks
//     .filter(Boolean)
//     .sort((a, b) => (b.drawPercentage ?? 0) - (a.drawPercentage ?? 0));

//   try {
//     const res = await Result.insertMany(results);
//     if (res) console.log(results.length, " Results have been saved!");
//     return;
//   } catch (err) {
//     console.error(
//       "insertMany error:",
//       err?.writeErrors?.map((e) => e.message) ?? err
//     );
//   }
//   return;
// }

// processData().catch((e) => {
//   console.error(e);
//   // process.exit(1);
// });

// * Medium one

import {
  Fixture,
  Home,
  Overall,
  Away,
  Result,
  Leagues,
} from "../models/virtualModel.js";
import { calculateDrawProbabilityDC } from "../features.js";
import connect from "../../database.js";

const norm = (s = "") =>
  s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/gi, " ")
    .trim();

async function processData() {
  await connect();

  const [fixtures, overalls, homes, aways, leagues] = await Promise.all([
    Fixture.find().lean(),
    Overall.find().lean(),
    Home.find().lean(),
    Away.find().lean(),
    Leagues.find().lean(),
  ]);

  const OMAP = new Map(overalls.map((t) => [norm(t.team), t]));
  const HMAP = new Map(homes.map((t) => [norm(t.team), t]));
  const AMAP = new Map(aways.map((t) => [norm(t.team), t]));
  const LMAP = new Map(leagues.map((l) => [l.league, l]));

  // ---------- MEDIUM FILTER CONSTANTS ----------
  const MIN_SEASON_GAMES = 4; // soft: 3, strict: 5
  const MAX_XG_PER_TEAM = 1.45; // soft-ish: ~1.4, strict: 1.35
  const MAX_XGA_PER_TEAM = 1.4; // strict: 1.3
  const MIN_DRAW_PCT = 16; // soft: 15, strict: 18
  const MIN_DRAW_BONUS = 23; // soft: 22, strict: 24
  const MAX_RANK_GAP = 12; // soft: 14, strict: 10
  const MAX_ATT_DELTA = 0.6; // soft: 0.9, strict: 0.45
  const SCORE_KEEP_THRESHOLD = 1.15; // soft: 1.0, strict: 1.25
  const PROB_KEEP_THRESHOLD = 0.24; // soft: 0.20, strict: 0.28

  const results = fixtures
    .map((game) => {
      if (!game?.home || !game?.away) return null;

      const keyH = norm(game.home);
      const keyA = norm(game.away);

      const HO = OMAP.get(keyH);
      const AO = OMAP.get(keyA);
      if (!HO || !AO) return null;

      // keep same-league like in strict version
      if (!HO.league || !AO.league || HO.league !== AO.league) return null;

      const HT = HMAP.get(keyH) ?? HO;
      const AT = AMAP.get(keyA) ?? AO;

      const leagueRow = LMAP.get(HO.league);
      if (!leagueRow) return null;

      // enough data, but not as strict as 5
      if (
        (HO.totalGames ?? 0) < MIN_SEASON_GAMES ||
        (AO.totalGames ?? 0) < MIN_SEASON_GAMES
      ) {
        return null;
      }

      const h = HT;
      const a = AT;

      // basic xG/xGA environment gates (medium tight)
      if ((h.expectedGoals ?? 99) > MAX_XG_PER_TEAM) return null;
      if ((a.expectedGoals ?? 99) > MAX_XG_PER_TEAM) return null;
      if ((h.expectedConcededGoals ?? 99) > MAX_XGA_PER_TEAM) return null;
      if ((a.expectedConcededGoals ?? 99) > MAX_XGA_PER_TEAM) return null;

      let score = 0;

      // xG/xGA scoring (slightly softer than strict)
      if ((h.expectedGoals ?? 99) <= MAX_XG_PER_TEAM) score += 0.4;
      if ((a.expectedGoals ?? 99) <= MAX_XG_PER_TEAM) score += 0.4;
      if ((h.expectedConcededGoals ?? 99) <= MAX_XGA_PER_TEAM) score += 0.3;
      if ((a.expectedConcededGoals ?? 99) <= MAX_XGA_PER_TEAM) score += 0.3;

      // draw tendency (medium thresholds)
      const hDrawPct = h.matchesDrawed ?? HO.matchesDrawed ?? 0;
      const aDrawPct = a.matchesDrawed ?? AO.matchesDrawed ?? 0;
      if (hDrawPct >= MIN_DRAW_PCT) score += 0.4;
      if (aDrawPct >= MIN_DRAW_PCT) score += 0.4;
      if (hDrawPct >= MIN_DRAW_BONUS) score += 0.2;
      if (aDrawPct >= MIN_DRAW_BONUS) score += 0.2;

      // rank gap (medium window)
      const gap = Math.abs((HO.rank ?? 99) - (AO.rank ?? 99));
      if (gap <= MAX_RANK_GAP) score += 0.45; // main bonus
      if (gap <= 8) score += 0.2; // extra for very close teams

      // attack balance (medium)
      const attDelta = Math.abs(
        (h.expectedGoals ?? 0) - (a.expectedGoals ?? 0)
      );
      if (attDelta <= MAX_ATT_DELTA) score += 0.3;
      if (attDelta <= 0.35) score += 0.18;

      // bonus for not being extreme top/bottom
      const homeOk = (HO.rank ?? 0) >= 1 && (HO.rank ?? 0) <= 20;
      const awayOk = (AO.rank ?? 0) >= 1 && (AO.rank ?? 0) <= 20;
      if (homeOk) score += 0.1;
      if (awayOk) score += 0.1;

      const homePkg = {
        team: HO.team,
        overall: HO,
        home: HT === HO ? undefined : HT,
      };
      const awayPkg = {
        team: AO.team,
        overall: AO,
        away: AT === AO ? undefined : AT,
      };

      const prob = calculateDrawProbabilityDC(homePkg, awayPkg, game.date, {
        leagueAvgGoalsForPerTeam: leagueRow.leagueAvgGoalsForPerTeam,
        leagueAvgGoalsAgainstPerTeam: leagueRow.leagueAvgGoalsAgainstPerTeam,
        priorStrengthK: 10,
        homeAdvFactor: 1.03,
        rho: 0.06,
        K: 10,
      });

      const probFrac = (prob?.drawPercentage ?? 0) / 100;

      if (score >= SCORE_KEEP_THRESHOLD || probFrac >= PROB_KEEP_THRESHOLD) {
        return {
          ...prob,
          league: HO.league,
          fixture: { date: game.date, home: game.home, away: game.away },
          debug: {
            score: Number(score.toFixed(2)),
            prob: Number(probFrac.toFixed(4)),
            gap,
            hDrawPct,
            aDrawPct,
            attDelta: Number(attDelta.toFixed(2)),
            usedSplit: { homeUsedSplit: HT !== HO, awayUsedSplit: AT !== AO },
          },
        };
      }

      return null;
    })
    .filter(Boolean)
    .sort((a, b) => (b.drawPercentage ?? 0) - (a.drawPercentage ?? 0));

  try {
    if (results.length === 0) {
      console.log("No matches passed the medium filters.");
      return;
    }
    const res = await Result.insertMany(results, { ordered: false });
    if (res) console.log(results.length, "medium-filter results saved!");
  } catch (err) {
    console.error(
      "insertMany error:",
      err?.writeErrors?.map((e) => e.message) ?? err
    );
  }
}

processData().catch(console.error);

// * Hard one

// import {
//   Fixture,
//   Home,
//   Overall,
//   Away,
//   Result,
//   Leagues,
// } from "../models/virtualModel.js";
// import { calculateDrawProbabilityDC } from "../features.js";
// import connect from "../../database.js";

// const norm = (s = "") =>
//   s
//     .toLowerCase()
//     .normalize("NFD")
//     .replace(/[\u0300-\u036f]/g, "")
//     .replace(/[^a-z0-9]+/gi, " ")
//     .trim();

// async function processData() {
//   await connect();

//   const [fixtures, overalls, homes, aways, leagues] = await Promise.all([
//     Fixture.find().lean(),
//     Overall.find().lean(),
//     Home.find().lean(),
//     Away.find().lean(),
//     Leagues.find().lean(),
//   ]);

//   const OMAP = new Map(overalls.map((t) => [norm(t.team), t]));
//   const HMAP = new Map(homes.map((t) => [norm(t.team), t]));
//   const AMAP = new Map(aways.map((t) => [norm(t.team), t]));
//   const LMAP = new Map(leagues.map((l) => [l.league, l])); // faster than find()

//   const MIN_SEASON_GAMES = 5; // stricter (was 3)
//   const MAX_XG_PER_TEAM = 1.35; // lower than before
//   const MAX_XGA_PER_TEAM = 1.3; // lower than before
//   const MIN_DRAW_PCT = 18; // higher than before
//   const MIN_DRAW_BONUS = 24; // bonus tier
//   const MAX_RANK_GAP = 10; // tighter gap (was 14/22)
//   const MAX_ATT_DELTA = 0.45; // tighter balance (was 0.9/0.5)
//   const SCORE_KEEP_THRESHOLD = 1.25; // stricter (was 1.0)
//   const PROB_KEEP_THRESHOLD = 0.28; // stricter (was 0.20)

//   const results = fixtures
//     .map((game) => {
//       if (!game?.home || !game?.away) return null;

//       const keyH = norm(game.home);
//       const keyA = norm(game.away);

//       const HO = OMAP.get(keyH);
//       const AO = OMAP.get(keyA);
//       if (!HO || !AO) return null;

//       // Enforce same-league matches (strict)
//       if (!HO.league || !AO.league || HO.league !== AO.league) return null;

//       // Split rows (fallback to overall if missing)
//       const HT = HMAP.get(keyH) ?? HO;
//       const AT = AMAP.get(keyA) ?? AO;

//       // Must-have league averages
//       const leagueRow = LMAP.get(HO.league);
//       if (!leagueRow) return null;

//       // Hard gate: enough season games
//       if (
//         (HO.totalGames ?? 0) < MIN_SEASON_GAMES ||
//         (AO.totalGames ?? 0) < MIN_SEASON_GAMES
//       ) {
//         return null;
//       }

//       const h = HT;
//       const a = AT;

//       // Another hard gate: defensive/attacking environment bounded
//       if ((h.expectedGoals ?? 99) > MAX_XG_PER_TEAM) return null;
//       if ((a.expectedGoals ?? 99) > MAX_XG_PER_TEAM) return null;
//       if ((h.expectedConcededGoals ?? 99) > MAX_XGA_PER_TEAM) return null;
//       if ((a.expectedConcededGoals ?? 99) > MAX_XGA_PER_TEAM) return null;

//       // Scoring
//       let score = 0;

//       // xG/xGA bands (already hard-gated above, but still reward good cases)
//       if ((h.expectedGoals ?? 99) <= MAX_XG_PER_TEAM) score += 0.45;
//       if ((a.expectedGoals ?? 99) <= MAX_XG_PER_TEAM) score += 0.45;
//       if ((h.expectedConcededGoals ?? 99) <= MAX_XGA_PER_TEAM) score += 0.35;
//       if ((a.expectedConcededGoals ?? 99) <= MAX_XGA_PER_TEAM) score += 0.35;

//       // Draw tendency (stricter bars)
//       const hDrawPct = h.matchesDrawed ?? HO.matchesDrawed ?? 0;
//       const aDrawPct = a.matchesDrawed ?? AO.matchesDrawed ?? 0;
//       if (hDrawPct >= MIN_DRAW_PCT) score += 0.45;
//       if (aDrawPct >= MIN_DRAW_PCT) score += 0.45;
//       if (hDrawPct >= MIN_DRAW_BONUS) score += 0.25;
//       if (aDrawPct >= MIN_DRAW_BONUS) score += 0.25;

//       // Rank gap (tighter)
//       const gap = Math.abs((HO.rank ?? 99) - (AO.rank ?? 99));
//       if (gap <= MAX_RANK_GAP) score += 0.5;
//       if (gap <= 6) score += 0.25; // extra for very close strength

//       // Attack balance (tighter)
//       const attDelta = Math.abs(
//         (h.expectedGoals ?? 0) - (a.expectedGoals ?? 0)
//       );
//       if (attDelta <= MAX_ATT_DELTA) score += 0.35;
//       if (attDelta <= 0.25) score += 0.2;

//       // Slight bonus if both teams are not extreme bottom/top
//       const homeOk = (HO.rank ?? 0) >= 2 && (HO.rank ?? 0) <= 18;
//       const awayOk = (AO.rank ?? 0) >= 2 && (AO.rank ?? 0) <= 18;
//       if (homeOk) score += 0.1;
//       if (awayOk) score += 0.1;

//       // Build packages
//       const homePkg = {
//         team: HO.team,
//         overall: HO,
//         home: HT === HO ? undefined : HT,
//       };
//       const awayPkg = {
//         team: AO.team,
//         overall: AO,
//         away: AT === AO ? undefined : AT,
//       };

//       const prob = calculateDrawProbabilityDC(homePkg, awayPkg, game.date, {
//         leagueAvgGoalsForPerTeam: leagueRow.leagueAvgGoalsForPerTeam,
//         leagueAvgGoalsAgainstPerTeam: leagueRow.leagueAvgGoalsAgainstPerTeam,
//         priorStrengthK: 10,
//         homeAdvFactor: 1.03,
//         rho: 0.06,
//         K: 10,
//       });

//       const probFrac = (prob?.drawPercentage ?? 0) / 100;

//       // Final keep rule (stricter)
//       if (score >= SCORE_KEEP_THRESHOLD || probFrac >= PROB_KEEP_THRESHOLD) {
//         return {
//           ...prob,
//           league: HO.league,
//           debug: {
//             score: Number(score.toFixed(2)),
//             prob: Number(probFrac.toFixed(4)),
//             gap,
//             hDrawPct,
//             aDrawPct,
//             attDelta: Number(attDelta.toFixed(2)),
//             usedSplit: { homeUsedSplit: HT !== HO, awayUsedSplit: AT !== AO },
//           },
//         };
//       }

//       return null;
//     })
//     .filter(Boolean)
//     .sort((a, b) => (b.drawPercentage ?? 0) - (a.drawPercentage ?? 0));

//   try {
//     if (results.length === 0) {
//       console.log("No matches passed the stricter filters.");
//       return;
//     }
//     const res = await Result.insertMany(results, { ordered: false });
//     if (res) console.log(results.length, "results saved!");
//   } catch (err) {
//     console.error(
//       "insertMany error:",
//       err?.writeErrors?.map((e) => e.message) ?? err
//     );
//   }
// }

// processData().catch(console.error);
