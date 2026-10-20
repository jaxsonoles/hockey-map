import { describe, expect, it } from "vitest";
import { buildTeammateGraph, findTeammatePath, getTeammates } from "@/lib/services/teammates";
import { comparePlayers, getDevelopmentTrajectory } from "@/lib/services/players";
import { MockProvider } from "@/lib/data/mock-provider";
import { makeProvider } from "./fixtures";

describe("getTeammates", () => {
  it("lists players who shared a team-season", async () => {
    const mates = await getTeammates(makeProvider(), 2);
    expect(mates.map((m) => m.player.name).sort()).toEqual(["Ava Test", "Cal Test"]);
    const ava = mates.find((m) => m.player.id === 1)!;
    expect(ava.shared).toEqual([
      expect.objectContaining({ team: { id: 1, name: "London Knights" }, season: expect.objectContaining({ slug: "2020-2021" }) }),
    ]);
  });

  it("does not link players on the same team in different seasons", async () => {
    // Eli played for Ottawa in 2020-21; Ava joined Ottawa in 2021-22.
    expect(await getTeammates(makeProvider(), 5)).toEqual([]);
  });
});

describe("findTeammatePath", () => {
  it("finds the shortest chain with the linking stint on each step", async () => {
    const path = await findTeammatePath(makeProvider(), 1, 4);
    expect(path?.map((s) => s.player.name)).toEqual(["Ava Test", "Ben Test", "Cal Test", "Dee Test"]);
    expect(path?.[0].via).toBeNull();
    expect(path?.map((s) => s.via?.team.name ?? null)).toEqual([
      null,
      "London Knights",
      "Toronto Marlies",
      "Toronto Maple Leafs",
    ]);
  });

  it("is symmetric", async () => {
    const path = await findTeammatePath(makeProvider(), 4, 1);
    expect(path?.map((s) => s.player.id)).toEqual([4, 3, 2, 1]);
    expect(path?.[1].via?.team.name).toBe("Toronto Maple Leafs");
  });

  it("returns null when unreachable or beyond maxDepth", async () => {
    expect(await findTeammatePath(makeProvider(), 1, 5)).toBeNull();
    expect(await findTeammatePath(makeProvider(), 1, 4, 2)).toBeNull();
    expect(await findTeammatePath(makeProvider(), 1, 999)).toBeNull();
  });

  it("returns a single step for the same player", async () => {
    expect(await findTeammatePath(makeProvider(), 3, 3)).toEqual([{ player: { id: 3, name: "Cal Test" }, via: null }]);
  });

  it("connects players in the generated mock dataset", async () => {
    const provider = new MockProvider();
    const { data } = await provider.searchPlayers({ league: "nhl", limit: 2 });
    const path = await findTeammatePath(provider, data[0].id, data[1].id);
    expect(path).not.toBeNull();
    expect(path![0].player.id).toBe(data[0].id);
    expect(path![path!.length - 1].player.id).toBe(data[1].id);
  });
});

describe("buildTeammateGraph", () => {
  it("builds nodes by depth and links between included nodes", async () => {
    const graph = await buildTeammateGraph(makeProvider(), 2, { depth: 2 });
    expect(graph?.nodes.map((n) => [n.id, n.depth]).sort()).toEqual([
      [1, 1],
      [2, 0],
      [3, 1],
      [4, 2],
    ]);
    expect(graph?.links.map((l) => [l.source, l.target]).sort()).toEqual([
      [1, 2],
      [2, 3],
      [3, 4],
    ]);
    expect(graph?.truncated).toBe(false);
  });

  it("caps node count", async () => {
    const graph = await buildTeammateGraph(makeProvider(), 2, { depth: 2, maxNodes: 2 });
    expect(graph?.nodes).toHaveLength(2);
    expect(graph?.truncated).toBe(true);
  });
});

describe("comparePlayers", () => {
  it("finds direct links and common teammates", async () => {
    const result = await comparePlayers(makeProvider(), [1, 3]);
    expect(result.profiles).toHaveLength(2);
    expect(result.links).toEqual([]);
    expect(result.commonTeammates.map((c) => c.player.name)).toEqual(["Ben Test"]);

    const direct = await comparePlayers(makeProvider(), [3, 4]);
    expect(direct.links).toHaveLength(1);
    expect(direct.links[0].shared[0].team.name).toBe("Toronto Maple Leafs");
  });
});

describe("getDevelopmentTrajectory", () => {
  it("places a player's seasons against same-birth-year peers", async () => {
    const t = await getDevelopmentTrajectory(makeProvider(), 1);
    expect(t?.cohortLabel).toBe("2003-born skaters");
    expect(t?.cohortSize).toBe(3); // Ava, Ben, Eli
    expect(t?.points.map((p) => p.age)).toEqual([17, 18]);
    // Ava's 1.0 PPG beats Ben's 0.5 and Eli's 0.5 at 17
    expect(t?.points[0].cohortPercentile).toBeCloseTo((2 + 0.5) / 3 * 100);
  });
});
