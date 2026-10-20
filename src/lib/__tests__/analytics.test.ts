import { describe, expect, it } from "vitest";
import { toNhle } from "@/lib/analytics/nhle";
import { summarizeSeasons } from "@/lib/analytics/seasons";
import { careerSummary } from "@/lib/analytics/career";
import { cohortCurve, percentileRank, quantile } from "@/lib/analytics/trajectory";
import { players, stats } from "./fixtures";

const ava = players[0];
const avaRows = stats.filter((r) => r.player.id === ava.id);

describe("toNhle", () => {
  it("translates points per game to an 82-game NHL equivalent", () => {
    // 1.0 PPG in the OHL (factor 0.14) -> 0.14 * 82
    expect(toNhle(60, 60, "ohl")).toBeCloseTo(11.48);
    expect(toNhle(41, 82, "nhl")).toBeCloseTo(41);
  });

  it("returns null for unknown leagues and zero games", () => {
    expect(toNhle(10, 10, "beer-league")).toBeNull();
    expect(toNhle(0, 0, "nhl")).toBeNull();
  });
});

describe("summarizeSeasons", () => {
  const seasons = summarizeSeasons(ava, avaRows);

  it("merges a mid-season trade into one season", () => {
    expect(seasons).toHaveLength(2);
    const traded = seasons[1];
    expect(traded.season.slug).toBe("2021-2022");
    expect(traded.teams.map((t) => t.name)).toEqual(["London Knights", "Ottawa 67's"]);
    expect(traded.GP).toBe(60);
    expect(traded.PTS).toBe(60);
    expect(traded.ppg).toBe(1);
  });

  it("computes age as season start year minus birth year", () => {
    expect(seasons.map((s) => s.age)).toEqual([17, 18]);
  });
});

describe("careerSummary", () => {
  it("totals the career and finds the peak NHLe season", () => {
    const career = careerSummary(summarizeSeasons(ava, avaRows));
    expect(career.GP).toBe(120);
    expect(career.PTS).toBe(120);
    expect(career.seasons).toBe(2);
    expect(career.peak?.season.slug).toBe("2020-2021");
    expect(career.leagues.map((l) => l.slug)).toEqual(["ohl"]);
  });
});

describe("cohort statistics", () => {
  it("computes quantiles with interpolation", () => {
    expect(quantile([1, 2, 3, 4], 0.5)).toBe(2.5);
    expect(quantile([5], 0.75)).toBe(5);
  });

  it("ranks a value within its peers", () => {
    expect(percentileRank(3, [1, 2, 3, 4])).toBe(62.5);
    expect(percentileRank(1, [])).toBeNull();
  });

  it("groups NHLe by age and skips tiny samples", () => {
    const curve = cohortCurve([
      summarizeSeasons(ava, avaRows),
      summarizeSeasons(players[1], stats.filter((r) => r.player.id === 2)),
    ]);
    const age17 = curve.find((p) => p.age === 17)!;
    expect(age17.count).toBe(2);
    expect(age17.mean).toBeCloseTo((toNhle(60, 60, "ohl")! + toNhle(25, 50, "ohl")!) / 2);
  });
});
