import { describe, expect, it } from "vitest";
import { classifyAssignmentConflict } from "@/modules/booking/domain/assignment-conflict";

const start = new Date("2026-12-11T08:00:00+07:00");
const at = (minutes: number) => new Date(start.getTime() + minutes * 60_000);

describe("classifyAssignmentConflict", () => {
  it("blocks overlapping assignments for the same guide", () => {
    expect(classifyAssignmentConflict(
      { guideId: "gm-1", roomId: null, startAt: at(0), endAt: at(120) },
      { guideId: "gm-1", roomId: null, startAt: at(119), endAt: at(240) },
    )).toBe("overlap");
  });

  it("blocks overlapping assignments for the same room", () => {
    expect(classifyAssignmentConflict(
      { guideId: null, roomId: "room-1", startAt: at(0), endAt: at(120) },
      { guideId: null, roomId: "room-1", startAt: at(120), endAt: at(240) },
    )).toBe(null);
    expect(classifyAssignmentConflict(
      { guideId: null, roomId: "room-1", startAt: at(0), endAt: at(121) },
      { guideId: null, roomId: "room-1", startAt: at(120), endAt: at(240) },
    )).toBe("overlap");
  });

  it("requires confirmation for a guide turnaround under four hours in either order", () => {
    expect(classifyAssignmentConflict(
      { guideId: "gm-1", roomId: null, startAt: at(0), endAt: at(120) },
      { guideId: "gm-1", roomId: null, startAt: at(239), endAt: at(360) },
    )).toBe("short_guide_gap");
    expect(classifyAssignmentConflict(
      { guideId: "gm-1", roomId: null, startAt: at(240), endAt: at(360) },
      { guideId: "gm-1", roomId: null, startAt: at(0), endAt: at(120) },
    )).toBe("short_guide_gap");
  });

  it("allows exactly four hours and ignores unrelated guides", () => {
    expect(classifyAssignmentConflict(
      { guideId: "gm-1", roomId: null, startAt: at(0), endAt: at(120) },
      { guideId: "gm-1", roomId: null, startAt: at(360), endAt: at(480) },
    )).toBe(null);
    expect(classifyAssignmentConflict(
      { guideId: "gm-1", roomId: null, startAt: at(0), endAt: at(120) },
      { guideId: "gm-2", roomId: null, startAt: at(121), endAt: at(240) },
    )).toBe(null);
  });
});
