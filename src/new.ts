import { Cluster } from "puppeteer-cluster";
import { flashscoreMap } from "./map.js";
import connect from "../database.js";
import {
  Overall,
  Away,
  Home,
  Fixture,
  Leagues,
} from "./models/virtualModel.js";
import { fixturesTask } from "./fn/fixturesTask.ts";
import { standingsTask } from "./fn/standingTasks.ts";
import type { FixturesType, LeagueType, StatsType } from "./types.ts";

const newMap = flashscoreMap.map(({ fixtures, standings }) => {
  return {
    fixtures,
    overall: standings,
    home: standings.replace("overall", "home"),
    away: standings.replace("overall", "away"),
  };
});

(async () => {
  await connect();

  // * Teams
  const overall: StatsType = [];
  const home: StatsType = [];
  const away: StatsType = [];

  // * Fixtures
  const fixtures: FixturesType = [];

  // * Leagues
  const leagues: LeagueType = [];

  const cluster = await Cluster.launch({
    concurrency: Cluster.CONCURRENCY_CONTEXT,
    maxConcurrency: 4, // <-- not 200
    puppeteerOptions: {
      headless: false,
      args: ["--no-sandbox", "--disable-dev-shm-usage"],
      defaultViewport: null,
    },
    timeout: 90_000,
  });

  cluster.on("taskerror", (err, data) => {
    console.error(`Error crawling ${data?.url ?? data}: ${err?.message}`);
  });

  for (const item of newMap) {
    await cluster.queue({ url: item.fixtures, fixtures }, fixturesTask);
    await cluster.queue(
      {
        url: item.overall,
        type: "overall",
        standings: overall,
        league: leagues,
      },
      standingsTask
    );
    await cluster.queue(
      { url: item.home, type: "home", standings: home },
      standingsTask
    );
    await cluster.queue(
      { url: item.away, type: "away", standings: away },
      standingsTask
    );
  }

  await cluster.idle();
  await cluster.close();

  // 1) Flatten the nested arrays coming from standingsTask
  const overallFlat = overall.filter(Boolean).flat();
  const homeFlat = home.filter(Boolean).flat();
  const awayFlat = away.filter(Boolean).flat();
  const fixturesFlat = fixtures.filter(Boolean).flat();
  const leaguesFlat = leagues.filter(Boolean).flat();

  try {
    console.log(
      "overallFlat:",
      overallFlat.length,
      "homeFlat:",
      homeFlat.length,
      "awayFlat:",
      awayFlat.length,
      "fixtures:  ",
      fixturesFlat.length,
      "leagues: ",
      leaguesFlat.length
    );

    await Overall.insertMany(overallFlat, { ordered: false });
    await Home.insertMany(homeFlat, { ordered: false });
    await Away.insertMany(awayFlat, { ordered: false });
    await Fixture.insertMany(fixturesFlat, { ordered: false });
    await Leagues.insertMany(leaguesFlat, { ordered: false });
    // eslint-disable-next-line
  } catch (err: any) {
    console.error(
      "insertMany error:",
      err?.writeErrors?.map((e: Error) => e.message) ?? err
    );
  }

  console.log("data Storaged!");
  return;
})();

// * Options available

// leagueAvgGoalsForPerTeam = 1.35,
// leagueAvgGoalsAgainstPerTeam = 1.35,
// priorStrengthK = 10,
// homeAdvFactor = 1.1,
// rho = 0.06,
// K = 10,
// calibrate = null, // { a, b } if you have them
