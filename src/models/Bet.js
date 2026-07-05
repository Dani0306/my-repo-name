import mongoose from "mongoose";

const { Schema } = mongoose;

export const betSchema = new Schema(
  {
    league: { type: String, default: "" },
    progression: { type: mongoose.Schema.Types.ObjectId, ref: "Progression" },
    user: { type: String },
    bet: { type: String },
    odd: { type: Number },
    stake: { type: Number },
    amount: { type: Number },
    result: { type: String, default: null },
    status: {
      type: String,
      enum: ["pending", "won", "lost"],
      default: "pending",
    },
    drawPercentage: { type: Number, default: 0 },
    adventage: { type: Number, default: 0 },
    date: { type: String },
  },
  {
    timestamps: true,
    versionKey: false,
  }
);

const Bet = mongoose.model("Bet", betSchema);

export default Bet;
