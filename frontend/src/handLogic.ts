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

export function declarerPoints(
  value: string,
  points: Record<string, string>,
  declarer: string,
): number | null {
  if (value.trim() === "") {
    return null;
  }
  let othersTotal = 0;
  for (const [name, text] of Object.entries(points)) {
    if (name !== declarer) {
      const score = parseInt(text, 10);
      othersTotal += score;
    }
  }
  return parseInt(value, 10) - othersTotal;
}
