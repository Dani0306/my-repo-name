import { Router } from "express";
import Bet from "../models/Bet.js";
import Progression from "../models/Progression.js";
import { handleError, success } from "../lib/utils.js";
import { TOTAL_BANK } from "../lib/constants.js";
import { Result } from "../models/virtualModel.js";

const router = Router();

// * Get all bets from a progression

router.get("/progression/:progression", async (req, res) => {
  try {
    const { progression } = req.params;
    const bets = await Bet.find({ progression });

    return success(res, bets);
  } catch (error) {
    return handleError(res, error, "Failed getting bets from progression.");
  }
});

// * Get one bet

router.get("/one/:id", async (req, res) => {
  try {
    const { id } = req.params;
    const bet = await Bet.findById(id).populate("progression").lean();

    return success(res, bet);
  } catch (error) {
    return handleError(res, error, "Failed getting bet.");
  }
});

// * Get all bets from user

router.get("/all/:user", async (req, res) => {
  try {
    const { user } = req.params;
    const { status, stake, date } = req.query;

    const and = [{ user }];

    if (status) and.push({ status });
    if (stake) and.push({ stake });
    if (date) and.push({ date });

    const filter = { $and: and };
    const bets = (await Bet.find(filter).lean()).reverse();

    return success(res, bets);
  } catch (error) {
    return handleError(res, error, "Failed getting bets.");
  }
});

// * Create bet

router.post("/create", async (req, res) => {
  try {
    const { user, bet, odd, drawPercentage, progressionNumber, date, league } =
      req.body;

    const currentProgression = await Progression.findOne({
      user,
      progressionNumber,
    }).populate([{ path: "bets" }]);

    // * Updading results status

    const splitted = bet.split(" VS ");

    const open = await Result.find({ type: "open" });

    if (open.length > 0) {
      await Result.findOneAndUpdate(
        {
          homeTeam: splitted[0],
        },
        {
          type: "pending",
        },
        {
          new: true,
        }
      );
    } else {
      await Result.findOneAndUpdate(
        { homeTeam: splitted[0] },
        {
          type: "open",
        },
        {
          new: true,
        }
      );

      const stake = currentProgression.bets.length + 1;
      const amount =
        currentProgression.bets.length === 0
          ? TOTAL_BANK / 400
          : currentProgression.bets.at(-1).amount * 1.5;

      const saved = await new Bet({
        progression: currentProgression._id,
        user,
        bet,
        odd,
        drawPercentage,
        adventage: drawPercentage - 100 / odd,
        stake,
        amount,
        date,
        league,
      }).save();

      await Progression.findOneAndUpdate(
        { user: user, progressionNumber: progressionNumber },
        {
          $push: { bets: saved._id },
        },
        { new: true }
      );

      return success(res, saved);
    }

    return success(res, "Bet saved on que.");

    // updating progression
  } catch (error) {
    handleError(res, error, "Failed creating bet");
  }
});

// * Modify bet

router.post("/modify/:betId", async (req, res) => {
  try {
    const { betId } = req.params;
    const { status } = req.body;

    const updatedBet = await Bet.findByIdAndUpdate(
      betId,
      { status },
      { new: true }
    )
      .populate([
        {
          path: "progression",
          populate: {
            path: "bets",
          },
        },
      ])
      .lean();

    const splitted = updatedBet.bet.split(" VS ");

    await Result.findOneAndUpdate(
      { homeTeam: splitted[0] },
      {
        type: "closed",
      },
      {
        new: true,
      }
    );

    if (status === "won") {
      let totalSpent = 0;
      updatedBet.progression.bets.forEach((bet) => (totalSpent += bet.amount));

      await Progression.findByIdAndUpdate(
        updatedBet.progression._id,
        {
          status,
          profit: updatedBet.odd * updatedBet.amount - totalSpent,
          totalSpent,
        },
        { new: true }
      );

      await new Progression({
        progressionNumber: updatedBet.progression.progressionNumber + 1,
        user: updatedBet.user,
      }).save();
    }

    return success(res, updatedBet);
  } catch (error) {
    return handleError(res, error, "Failed updating bet.");
  }
});

export default router;

// * Delete all bets

router.delete("/all", async (req, res) => {
  try {
    const deleted = await Bet.deleteMany();
    return success(res, deleted);
  } catch (error) {
    return handleError(res, error, "Failed deleting bets.");
  }
});

// * Nulish a bet

router.post("/delete/one", async (req, res) => {
  try {
    const { id } = req.body;

    const bet = await Bet.findByIdAndDelete(id);

    await Progression.findByIdAndUpdate(bet.progression, {
      $pull: { bets: bet._id },
    });

    await Result.updateOne(
      { type: "open" },
      { type: "default" },
      { new: true }
    );

    return success(res, "Bet removed!");
  } catch (error) {
    return handleError(res, error, "Failed deleting bet.");
  }
});

// * Save result

router.post("/save/result", async (req, res) => {
  try {
    const { result, id } = req.body;

    const updatedBet = await Bet.findByIdAndUpdate(
      id,
      {
        result,
      },
      {
        new: true,
      }
    );

    return success(res, updatedBet);
  } catch (error) {
    return handleError(res, error, "Failed saving the result.");
  }
});
