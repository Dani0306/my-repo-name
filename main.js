import express from "express";
import morgan from "morgan";
import cors from "cors";
import connect from "./database.js";
import betRouter from "./src/routes/BetRoutes.js";
import progressionRouter from "./src/routes/ProgressionRoutes.js";
import reportRouter from "./src/routes/reportRoutes.js";
import resultRouter from "./src/routes/ResultRoutes.js";
import dotenv from "dotenv";

const app = express();

dotenv.config();

// *  Middlewares

app.use(express.json());
app.use(morgan("common"));
app.use(
  cors({
    origin: "http://localhost:3000",
    credentials: true, //^ <— required to allow cookies/Authorization across origins
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"],
  })
);

// * trust the first proxy (common for simple setups)
app.set("trust proxy", 1);

// * or to trust all proxies (careful, but common in managed platforms)
app.set("trust proxy", true);

// * Routes

app.use("/bet", betRouter);
app.use("/progression", progressionRouter);
app.use("/report", reportRouter);
app.use("/results", resultRouter);

// * Connect database

connect().then(() => {
  app.listen(4000, () => {
    console.log("App running");
    console.log("Database connected");
  });
});
