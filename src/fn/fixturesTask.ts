// fixturesTask.ts
import { Page } from "puppeteer";
import { prep } from "./prep.ts";

export const fixturesTask = async ({
  page,
  data,
}: {
  page: Page;
  data: {
    url: string;
    fixtures: Array<{ date: string; home: string; away: string }>;
  };
}) => {
  const { url, fixtures } = data;
  await prep(page);
  await page.goto(url, { waitUntil: "domcontentloaded", timeout: 25000 });
  await page
    .waitForSelector("div.event__match", { timeout: 15000 })
    .catch(() => {});

  const rows = await page.evaluate(() => {
    const out: Array<{ date: string; home: string; away: string }> = [];
    document.querySelectorAll("div.event__match").forEach((div) => {
      const date =
        div.querySelector(".event__stageTime")?.textContent?.trim() ?? "";
      const home =
        div.querySelector("div.event__homeParticipant")?.textContent?.trim() ??
        "";
      const away =
        div.querySelector("div.event__awayParticipant")?.textContent?.trim() ??
        "";
      if (!date || !home || !away) return;
      const ddmm = date
        .split(".")
        .slice(0, 2)
        .map((s) => s.trim())
        .join(" ");
      if (ddmm === "05 07") out.push({ date, home, away });
    });
    return out;
  });

  rows.forEach((r) => fixtures.push(r));
};
