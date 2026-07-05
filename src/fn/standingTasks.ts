import { Page } from "puppeteer";
import { prep } from "./prep.ts";
import type { LeagueType, StatsType } from "../types.ts";

export const standingsTask = async ({
  page,
  data,
}: {
  page: Page;

  data: {
    url: string;
    type: string;
    standings: StatsType;
    league?: LeagueType;
  };
}) => {
  const { url, standings, league } = data;
  await prep(page);
  await page.goto(url, { waitUntil: "domcontentloaded", timeout: 25_000 });
  await page
    .waitForSelector("div.ui-table__row", { timeout: 15_000 })
    .catch(() => {});

  const stats = await page.evaluate(() => {
    const league =
      document.querySelector("div.heading__name")?.textContent ?? "";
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
          league,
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

  if (league) {
    const leagueName = await page.evaluate(
      () => document.querySelector("div.heading__name")?.textContent ?? ""
    );

    let leagueAvgGoalsForPerTeam: number = 0;
    let leagueAvgGoalsAgainstPerTeam: number = 0;
    let totalGames: number = 0;

    stats.forEach((item) => {
      leagueAvgGoalsForPerTeam += item.goalsFor;
      leagueAvgGoalsAgainstPerTeam += item.goalsAgainst;
      totalGames += item.totalGames;
    });

    league.push({
      league: leagueName,
      leagueAvgGoalsForPerTeam: leagueAvgGoalsForPerTeam / totalGames,
      leagueAvgGoalsAgainstPerTeam: leagueAvgGoalsAgainstPerTeam / totalGames,
    });
  }

  standings.push(...stats);
};
