// ------- helpers -------
function poissonPMFSeries(lambda, K = 10) {
  const out = new Array(K + 1).fill(0);
  let p0 = Math.exp(-lambda);
  out[0] = p0;
  for (let k = 1; k <= K; k++) {
    p0 = (p0 * lambda) / k;
    out[k] = p0;
  }
  return out;
}

function dixonColesAdj(x, y, rho, lamHome, lamAway) {
  if (x === 0 && y === 0) return 1 - lamHome * lamAway * rho;
  if (x === 0 && y === 1) return 1 + lamHome * rho;
  if (x === 1 && y === 0) return 1 + lamAway * rho;
  if (x === 1 && y === 1) return 1 - rho;
  return 1;
}

function calibrateProb(p, a = 0, b = 1) {
  const eps = 1e-9;
  const pp = Math.max(eps, Math.min(1 - eps, p));
  const logit = Math.log(pp / (1 - pp));
  const z = a + b * logit;
  return 1 / (1 + Math.exp(-z));
}

function shrinkRate(observedPerGame, nGames, leagueMean, k = 10) {
  return (observedPerGame * nGames + leagueMean * k) / (nGames + k);
}

// Blend split with overall, both shrunk to league means, then weight by sample size
function blendSplitWithOverall(
  splitRate,
  splitN,
  overallRate,
  overallN,
  leagueMean,
  kSplit = 6, // prior for split
  kOverall = 8 // prior for overall
) {
  const splitShrunk = shrinkRate(splitRate, splitN, leagueMean, kSplit);
  const overallShrunk = shrinkRate(overallRate, overallN, leagueMean, kOverall);
  const wSplit = Math.max(0, splitN);
  const wOverall = Math.max(0, overallN);
  const denom = Math.max(1, wSplit + wOverall);
  return (splitShrunk * wSplit + overallShrunk * wOverall) / denom;
}

// Opponent-adjusted λ (keep clamp)
function combineAttackDefense(attFor, defAgainst, homeAdv = 1.1) {
  const base = Math.max(0.05, attFor) * Math.max(0.05, defAgainst);
  return Math.max(0.05, base * homeAdv);
}

// ------- main -------
/**
 * Split-aware calculateDrawProbabilityDC:
 * - If team objects have { overall, home, away }, use HOME split for home team,
 *   AWAY split for away team, blended with overall and shrunk to league means.
 * - Otherwise falls back to single-object behavior.
 */
export function calculateDrawProbabilityDC(teamA, teamB, gameDate, opts = {}) {
  const {
    leagueAvgGoalsForPerTeam = 1.35,
    leagueAvgGoalsAgainstPerTeam = 1.35,
    priorStrengthK = 10,
    homeAdvFactor = teamA?.home && teamB?.away ? 1.03 : 1.1,
    rho = 0.06,
    K = 10,
    calibrate = null, // { a, b }
  } = opts;

  const hasSplits =
    teamA &&
    teamA.overall &&
    (teamA.home || teamA.overall) &&
    teamB &&
    teamB.overall &&
    (teamB.away || teamB.overall);

  let attA, defA, attB, defB;

  if (hasSplits) {
    // Home team: use HOME split blended with OVERALL
    const h = teamA.home ?? teamA.overall;
    const oA = teamA.overall;
    const a_attA = blendSplitWithOverall(
      h.expectedGoals || 0,
      h.totalGames || 0,
      oA.expectedGoals || 0,
      oA.totalGames || 0,
      leagueAvgGoalsForPerTeam
    );
    const a_defA = blendSplitWithOverall(
      h.expectedConcededGoals || 0,
      h.totalGames || 0,
      oA.expectedConcededGoals || 0,
      oA.totalGames || 0,
      leagueAvgGoalsAgainstPerTeam
    );

    // Away team: use AWAY split blended with OVERALL
    const a = teamB.away ?? teamB.overall;
    const oB = teamB.overall;
    const a_attB = blendSplitWithOverall(
      a.expectedGoals || 0,
      a.totalGames || 0,
      oB.expectedGoals || 0,
      oB.totalGames || 0,
      leagueAvgGoalsForPerTeam
    );
    const a_defB = blendSplitWithOverall(
      a.expectedConcededGoals || 0,
      a.totalGames || 0,
      oB.expectedConcededGoals || 0,
      oB.totalGames || 0,
      leagueAvgGoalsAgainstPerTeam
    );

    attA = a_attA;
    defA = a_defA;
    attB = a_attB;
    defB = a_defB;
  } else {
    // Backward-compatible path (no splits)
    attA = shrinkRate(
      teamA.expectedGoals || 0,
      teamA.totalGames || 0,
      leagueAvgGoalsForPerTeam,
      priorStrengthK
    );
    defA = shrinkRate(
      teamA.expectedConcededGoals || 0,
      teamA.totalGames || 0,
      leagueAvgGoalsAgainstPerTeam,
      priorStrengthK
    );
    attB = shrinkRate(
      teamB.expectedGoals || 0,
      teamB.totalGames || 0,
      leagueAvgGoalsForPerTeam,
      priorStrengthK
    );
    defB = shrinkRate(
      teamB.expectedConcededGoals || 0,
      teamB.totalGames || 0,
      leagueAvgGoalsAgainstPerTeam,
      priorStrengthK
    );
  }

  // Build λ (venue-aware)
  const lambdaHome = combineAttackDefense(attA, defB, homeAdvFactor);
  const lambdaAway = Math.max(0.05, attB * defA);

  // Poisson + Dixon–Coles
  const ph = poissonPMFSeries(lambdaHome, K);
  const pa = poissonPMFSeries(lambdaAway, K);

  let pDraw = 0;
  for (let k = 0; k <= K; k++) {
    pDraw += ph[k] * pa[k] * dixonColesAdj(k, k, rho, lambdaHome, lambdaAway);
  }

  const finalProb = calibrate
    ? calibrateProb(pDraw, calibrate.a, calibrate.b)
    : pDraw;

  const homeName = teamA.team ?? teamA?.overall?.team;
  const awayName = teamB.team ?? teamB?.overall?.team;

  return {
    homeTeam: homeName,
    awayTeam: awayName,
    drawPercentage: Number((finalProb * 100).toFixed(4)),
    gameDate,
    meta: {
      lambdaHome: Number(lambdaHome.toFixed(4)),
      lambdaAway: Number(lambdaAway.toFixed(4)),
      rho,
      K,
      shrunk: {
        attA: Number(attA.toFixed(4)),
        defA: Number(defA.toFixed(4)),
        attB: Number(attB.toFixed(4)),
        defB: Number(defB.toFixed(4)),
      },
      params: {
        leagueAvgGoalsForPerTeam,
        leagueAvgGoalsAgainstPerTeam,
        priorStrengthK,
        homeAdvFactor,
        calibrate,
      },
      method: hasSplits
        ? "Dixon–Coles with split-aware blending (home/away ↔ overall ↔ league)"
        : "Dixon–Coles with league shrinkage",
    },
  };
}
