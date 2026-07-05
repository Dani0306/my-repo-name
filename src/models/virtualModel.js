import mongoose from "mongoose";

const overallModel = new mongoose.Schema(
  {
    league: { type: String },
    team: { type: String, required: true },
    totalGames: { type: Number, required: true },
    goalsFor: { type: Number, required: true },
    goalsAgainst: { type: Number, required: true },
    expectedGoals: { type: Number, required: true },
    expectedConcededGoals: { type: Number, required: true },
    matchesDrawed: { type: Number, required: true },
    rank: { type: Number, required: true },
  },
  {
    versionKey: false,
  }
);

export const Overall = mongoose.model("Overall", overallModel);

const homeModel = new mongoose.Schema(
  {
    league: { type: String },
    team: { type: String, required: true },
    totalGames: { type: Number, required: true },
    goalsFor: { type: Number, required: true },
    goalsAgainst: { type: Number, required: true },
    expectedGoals: { type: Number, required: true },
    expectedConcededGoals: { type: Number, required: true },
    matchesDrawed: { type: Number, required: true },
    rank: { type: Number, required: true },
  },
  {
    versionKey: false,
  }
);

export const Home = mongoose.model("Home", homeModel);

const awayModel = new mongoose.Schema(
  {
    league: { type: String },
    team: { type: String, required: true },
    totalGames: { type: Number, required: true },
    goalsFor: { type: Number, required: true },
    goalsAgainst: { type: Number, required: true },
    expectedGoals: { type: Number, required: true },
    expectedConcededGoals: { type: Number, required: true },
    matchesDrawed: { type: Number, required: true },
    rank: { type: Number, required: true },
  },
  {
    versionKey: false,
  }
);

export const Away = mongoose.model("Away", awayModel);

const fixtureModel = new mongoose.Schema({
  date: { type: String },
  home: { type: String },
  away: { type: String },
});

export const Fixture = mongoose.model("Fixture", fixtureModel);

const ResultSchema = new mongoose.Schema(
  {
    awayTeam: { type: String },
    homeTeam: { type: String },
    drawPercentage: { type: Number },
    gameDate: { type: String },
    league: { type: String, required: true },
    type: {
      type: String,
      enum: ["default", "pending", "open", "closed"],
      default: "default",
    },

    meta: {
      lambdaHome: { type: Number },
      lambdaAway: { type: Number },
      rho: { type: Number },
      K: { type: Number },

      shrunk: {
        attA: { type: Number },
        defA: { type: Number },
        attB: { type: Number },
        defB: { type: Number },
      },

      params: {
        leagueAvgGoalsForPerTeam: { type: Number },
        leagueAvgGoalsAgainstPerTeam: { type: Number },
        priorStrengthK: { type: Number },
        homeAdvFactor: { type: Number },
        calibrate: { type: mongoose.Schema.Types.Mixed, default: null }, // can be null or object
      },

      method: { type: String },
    },

    // Debug info
    debug: {
      score: { type: Number, required: true }, // Example: 1.25
      prob: { type: Number, required: true }, // Example: 0.28
      gap: { type: Number, required: true },
      hDrawPct: { type: Number, required: true },
      aDrawPct: { type: Number, required: true },
      attDelta: { type: Number, required: true },
      usedSplit: {
        homeUsedSplit: { type: Boolean, required: true },
        awayUsedSplit: { type: Boolean, required: true },
      },
    },
  },
  {
    timestamps: true,
  }
);

export const Result = mongoose.model("Result", ResultSchema);

const LeaguesSchema = new mongoose.Schema(
  {
    league: { type: String },
    leagueAvgGoalsForPerTeam: { type: Number },
    leagueAvgGoalsAgainstPerTeam: { type: Number },
  },
  {
    versionKey: false,
  }
);

export const Leagues = mongoose.model("Leagues", LeaguesSchema);
