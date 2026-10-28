export function findDeclarer(
  names: string[],
  points: Record<string, string>,
): string | null {
  const emptyNames: string[] = [];
  for (const name of names) {
    if (points[name] === undefined || points[name].trim() === "") {
      emptyNames.push(name);
    }
  }
  if (emptyNames.length === 1) {
    return emptyNames[0];
  }
  return null;
}
