import Progression from "../models/Progression.js";
import Bet from "../models/Bet.js";
import { Router } from "express";
import { handleError, success } from "../lib/utils.js";
import { TOTAL_BANK } from "../lib/constants.js";

const router = Router();

// * Get overall report

router.get("/getReport/:user", async (req, res) => {
  try {
    const { user } = req.params;
    const progressions = await Progression.find({ user })
      .populate({ path: "bets" })
      .lean();

    const profit = progressions.reduce((acc, el) => (acc += el.profit), 0);
    const bets = await Bet.find().lean();

    let report = {
      initialBudget: TOTAL_BANK ?? 0,

      totalBudgetUpdated: (TOTAL_BANK ?? 0) + (profit ?? 0),

      progressions_won: progressions
        ? progressions.filter((p) => p.status === "won").length
        : 0,

      totalProgressions: progressions?.length ?? 0,

      progressions_lost: progressions
        ? progressions.filter((p) => p.status === "lost").length
        : 0,

      totalProfit: profit ?? 0,

      totalBets: bets?.length ?? 0,

      averageBetsPerProgression: progressions?.length
        ? (bets?.length ?? 0) / progressions.length
        : 0,

      maxAttempt: progressions?.length
        ? progressions.reduce((acc, el) => Math.max(acc, el.bets.length), 0)
        : 0,

      biggestBet: bets?.length
        ? bets.reduce((acc, el) => Math.max(acc, el.amount), 0)
        : 0,

      profitPercentage: TOTAL_BANK ? ((profit ?? 0) / TOTAL_BANK) * 1000 : 0,

      hitRate: bets?.length
        ? (bets.filter((b) => b.status === "won").length / bets.length) * 100
        : 0,

      averageOdd: bets?.length
        ? bets.reduce((acc, el) => acc + el.odd, 0) / bets.length
        : 0,

      averageDrawPercentage: bets?.length
        ? bets.reduce((acc, el) => acc + el.drawPercentage, 0) / bets.length
        : 0,

      failureRisk: 0,

      overallAdventage: bets?.length
        ? bets.reduce((acc, el) => acc + el.adventage, 0) / bets.length
        : 0,
    };

    return success(res, report);
  } catch (error) {
    return handleError(res, error, "Failed getting overall report.");
  }
});

export default router;
