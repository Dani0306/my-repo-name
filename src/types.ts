export type FixturesType = Array<{
  date: string;
  home: string;
  away: string;
}>;

export type StatsType = Array<{
  league: string;
  team: string;
  totalGames: number;
  goalsFor: number;
  goalsAgainst: number;
  expectedGoals: number;
  expectedConcededGoals: number;
  matchesDrawed: number;
  rank: number;
}>;

export type LeagueType = Array<{
  league: string;
  leagueAvgGoalsForPerTeam: number;
  leagueAvgGoalsAgainstPerTeam: number;
}>;
