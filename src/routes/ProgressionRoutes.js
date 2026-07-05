import { Router } from "express";
import Progression from "../models/Progression.js";
import { handleError, success } from "../lib/utils.js";

const router = Router();

// * Get one progression

router.get("/one/:id", async (req, res) => {
  try {
    const { id } = req.params;

    const progression = await Progression.findById(id).populate("bets").lean();

    return success(res, progression);
  } catch (error) {
    return handleError(res, error, "Failed getting progression.");
  }
});

// * Get all progressions from user

router.get("/all/:user", async (req, res) => {
  try {
    const { user } = req.params;

    const progressions = await Progression.find({ user })
      .sort({ createdAt: -1 })
      .populate({ path: "bets" })
      .lean();

    return success(res, progressions);
  } catch (error) {
    return handleError(res, error, "Failed getting progressions.");
  }
});

// * Get current progression from user

router.get("/currentProgression/:user", async (req, res) => {
  try {
    const { user } = req.params;
    const currentProgression = await Progression.findOne({ user })
      .sort({ createdAt: -1 })
      .populate({
        path: "bets",
      })
      .lean();

    return success(res, currentProgression);
  } catch (error) {
    return handleError(res, error, "Failed getting current progression.");
  }
});

// * Check if this is the user's first progression

router.post("/check/:user", async (req, res) => {
  try {
    const { user } = req.params;
    const has = await Progression.exists({ user });
    if (!has) {
      const progression = await new Progression({
        user,
        progressionNumber: 1,
      }).save();
      return success(res, progression);
    }
    return res.status(404).json({ message: "User already has progressions." });
  } catch (error) {
    return handleError(res, error, "Failed validating first progression.");
  }
});

export default router;

// * Delete all Progressions

router.delete("/all", async (req, res) => {
  try {
    const deleted = await Progression.deleteMany();
    return success(res, deleted);
  } catch (error) {
    return handleError(res, error, "Failed deleting progressions.");
  }
});
