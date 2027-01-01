export const SESSION_XP_REWARD = 10

export function getServerXpReward(
  responseXp: number | undefined,
  previousTotalXp: number | undefined,
  updatedTotalXp: number,
): number | undefined {
  if (responseXp !== undefined) return Math.max(0, responseXp)
  if (previousTotalXp === undefined) return undefined

  const earned = updatedTotalXp - previousTotalXp
  return earned > 0 ? earned : undefined
}

export function getSessionXpAward(currentTotalXp: number): { earned: number; total: number } {
  return { earned: SESSION_XP_REWARD, total: currentTotalXp + SESSION_XP_REWARD }
}
