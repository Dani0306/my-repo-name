import { Router } from "express";
import { Result } from "../models/virtualModel.js";
import { success, handleError } from "../lib/utils.js";
const router = Router();

router.get("/all", async (_, res) => {
  try {
    const results = (await Result.find().lean()).filter(
      (result) => result.type !== "closed"
    );

    return success(res, results);
  } catch (error) {
    return handleError(res, error, "Failed getting results.");
  }
});

export default router;
