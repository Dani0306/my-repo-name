import mongoose from "mongoose";

const { Schema } = mongoose;

const progressionSchema = new Schema(
  {
    user: { type: String },
    progressionNumber: { type: Number, default: 0 },
    bets: [{ type: mongoose.Schema.Types.ObjectId, ref: "Bet" }],
    profit: { type: Number, default: 0 },
    totalSpent: { type: Number, default: 0 },
    status: {
      type: String,
      enum: ["pending", "won", "lost"],
      default: "pending",
    },
  },
  {
    timestamps: true,
    versionKey: false,
  }
);

const Progression = mongoose.model("Progression", progressionSchema);

export default Progression;
