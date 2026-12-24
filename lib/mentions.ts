function escapeRegExp(value: string) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/**
 * The user IDs mentioned as `@Full Name` in a comment. Longer names win, so
 * "@Ann Lee" does not also mention someone called "Ann".
 */
export function findMentionedUserIds(
  text: string,
  members: Array<{ userId: string; name: string }>,
): string[] {
  const names = [...new Set(members.map((member) => member.name))]
    .filter(Boolean)
    .sort((a, b) => b.length - a.length)
    .map(escapeRegExp);
  if (names.length === 0) return [];

  const pattern = new RegExp(`@(${names.join("|")})(?![\\p{L}\\p{N}_])`, "gu");
  const found = new Set([...text.matchAll(pattern)].map((match) => match[1]));
  return members
    .filter((member) => found.has(member.name))
    .map((member) => member.userId);
}
