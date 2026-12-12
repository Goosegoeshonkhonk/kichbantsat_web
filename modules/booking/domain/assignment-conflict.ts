export type AssignedInterval = {
  guideId: string | null;
  roomId: string | null;
  startAt: Date;
  endAt: Date;
};

export function classifyAssignmentConflict(candidate: AssignedInterval, existing: AssignedInterval, minimumGuideGapMs = 4 * 60 * 60 * 1000) {
  const sameGuide = Boolean(candidate.guideId && candidate.guideId === existing.guideId);
  const sameRoom = Boolean(candidate.roomId && candidate.roomId === existing.roomId);
  if (!sameGuide && !sameRoom) return null;

  const overlaps = candidate.startAt < existing.endAt && existing.startAt < candidate.endAt;
  if (overlaps) return "overlap" as const;
  if (!sameGuide) return null;

  const gap = candidate.endAt <= existing.startAt
    ? existing.startAt.getTime() - candidate.endAt.getTime()
    : candidate.startAt.getTime() - existing.endAt.getTime();
  return gap < minimumGuideGapMs ? "short_guide_gap" as const : null;
}
