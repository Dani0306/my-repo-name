import { Cluster } from "puppeteer-cluster";
import { flashscoreMap } from "./src/map.js";
import { calculateDrawProbabilityDC } from "./src/utils.js";
import { Page } from "puppeteer";

(async () => {
  const fixtures: Array<{
    date: string;
    home: string;
    away: string;
  }> = [];

  const rawStandings: Array<{
    team: string;
    totalGames: number;
    goalsFor: number;
    goalsAgainst: number;
    expectedGoals: number;
    expectedConcededGoals: number;
    matchesDrawed: number;
    rank: number;
  }> = [];

  const cluster = await Cluster.launch({
    concurrency: Cluster.CONCURRENCY_CONTEXT,
    maxConcurrency: 20, // <-- not 200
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

  async function prep(page: Page) {
    await page.setRequestInterception(true);
    // eslint-disable-next-line
    page.on("request", (req: any) => {
      const t = req.resourceType();
      if (["image", "font", "media", "stylesheet"].includes(t))
        return req.abort();
      req.continue();
    });
    page.setDefaultNavigationTimeout(25_000);
  }

  const fixturesTask = async ({
    page,
    data,
  }: {
    page: Page;
    data: { url: string };
  }) => {
    const { url } = data;
    await prep(page);
    await page.goto(url, { waitUntil: "domcontentloaded", timeout: 25_000 });
    await page
      .waitForSelector("div.event__match", { timeout: 15_000 })
      .catch(() => {});

    const rows = await page.evaluate(() => {
      const nodes = Array.from(document.querySelectorAll("div.event__match"));
      const out: Array<{ date: string; home: string; away: string }> = [];
      for (const div of nodes) {
        const date =
          div.querySelector("div.event__time")?.textContent?.trim() ?? "";
        const home =
          div
            .querySelector("div.event__homeParticipant")
            ?.textContent?.trim() ?? "";
        const away =
          div
            .querySelector("div.event__awayParticipant")
            ?.textContent?.trim() ?? "";
        if (!date || !home || !away) continue;
        const ddmm = date
          .split(".")
          .slice(0, 2)
          .map((s) => s.trim())
          .join(" ");
        if (ddmm === "01 11") out.push({ date, home, away });
      }
      return out;
    });

    for (const r of rows) fixtures.push({ ...r });
  };

  const standingsTask = async ({
    page,
    data,
  }: {
    page: Page;
    data: { url: string };
  }) => {
    const { url } = data;
    await prep(page);
    await page.goto(url, { waitUntil: "domcontentloaded", timeout: 25_000 });
    await page
      .waitForSelector("div.ui-table__row", { timeout: 15_000 })
      .catch(() => {});

    const stats = await page.evaluate(() => {
      return Array.from(document.querySelectorAll("div.ui-table__row")).map(
        (item) => {
          const team =
            item
              .querySelector("a.tableCellParticipant__name")
              ?.textContent?.trim() ?? "";
          const cells = Array.from(
            item.querySelectorAll("span.table__cell--value"),
            (td) => td.textContent?.trim() ?? ""
          );
          const rankRaw =
            item.querySelector("div.tableCellRank")?.textContent?.trim() ?? "";
          const gfga = (cells[4] || "0:0").split(":");
          const games = Number(cells[0]) || 0;
          const gf = Number(gfga[0]) || 0;
          const ga = Number(gfga[1]) || 0;

          return {
            team,
            totalGames: games,
            goalsFor: gf,
            goalsAgainst: ga,
            expectedGoals: games ? Number((gf / games).toFixed(2)) : 0,
            expectedConcededGoals: games ? Number((ga / games).toFixed(2)) : 0,
            matchesDrawed: games
              ? Number(((Number(cells[2] || 0) / games) * 100).toFixed(2))
              : 0,
            rank: Number((rankRaw.split(".")[0] || "0").trim()),
          };
        }
      );
    });
    // @ts-expect-error Puppeteer $x not typed in current defs
    rawStandings.push(stats);
  };

  for (const item of flashscoreMap) {
    if (item.fixtures) {
      await cluster.queue({ url: item.fixtures }, fixturesTask);
    }
    if (item.standings) {
      await cluster.queue({ url: item.standings }, standingsTask);
    }
  }

  await cluster.idle();
  await cluster.close();

  const standings = rawStandings.filter(Boolean).flat();

  const results = fixtures
    .map((game) => {
      const homeTeam = standings.find(
        (item) => item.team.toLowerCase() === game.home.toLowerCase()
      );
      const awayTeam = standings.find(
        (item) => item.team.toLowerCase() === game.away.toLowerCase()
      );

      let probability = null;

      if (
        homeTeam &&
        awayTeam &&
        homeTeam.totalGames >= 7 &&
        awayTeam.totalGames >= 7 &&
        // teams are low-scoring and defend well
        homeTeam.expectedGoals <= 1.4 &&
        awayTeam.expectedGoals <= 1.4 &&
        homeTeam.expectedConcededGoals <= 1.2 &&
        awayTeam.expectedConcededGoals <= 1.2 &&
        // both draw-prone
        homeTeam.matchesDrawed >= 25 &&
        awayTeam.matchesDrawed >= 25 &&
        // teams of similar strength
        Math.abs(homeTeam.rank - awayTeam.rank) <= 10 &&
        // attacking output balanced
        Math.abs(homeTeam.expectedGoals - awayTeam.expectedGoals) <= 0.4 &&
        // keep mid-table only (optional)
        homeTeam.rank > 3 &&
        awayTeam.rank > 3 &&
        homeTeam.rank < 17 &&
        awayTeam.rank < 17
      )
        probability = calculateDrawProbabilityDC(
          homeTeam,
          awayTeam,
          game.date,
          {}
        );

      return probability;
    })
    .filter(Boolean)
    .sort((a, b) => (b?.drawPercentage ?? 0) - (a?.drawPercentage ?? 0));

  console.log(results);
})();

// * Options available

// leagueAvgGoalsForPerTeam = 1.35,
// leagueAvgGoalsAgainstPerTeam = 1.35,
// priorStrengthK = 10,
// homeAdvFactor = 1.1,
// rho = 0.06,
// K = 10,
// calibrate = null, // { a, b } if you have them
