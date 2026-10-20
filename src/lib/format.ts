export const fmtInt = (n: number | null | undefined) =>
  n === null || n === undefined ? "–" : Math.round(n).toLocaleString("en-US");

export const fmtDec = (n: number | null | undefined, digits = 2) =>
  n === null || n === undefined || Number.isNaN(n) ? "–" : n.toFixed(digits);

/** .915 style save percentage */
export const fmtSvp = (n: number | null | undefined) =>
  n === null || n === undefined ? "–" : n.toFixed(3).replace(/^0/, "");

export const fmtPct = (n: number | null | undefined) => (n === null || n === undefined ? "–" : `${Math.round(n)}%`);

export const fmtHeight = (cm: number) => {
  const inches = Math.round(cm / 2.54);
  return `${Math.floor(inches / 12)}'${inches % 12}" (${cm} cm)`;
};

export const fmtWeight = (kg: number) => `${Math.round(kg * 2.20462)} lb (${kg} kg)`;

export const ordinal = (n: number) => {
  const s = ["th", "st", "nd", "rd"];
  const v = n % 100;
  return `${n}${s[(v - 20) % 10] ?? s[v] ?? s[0]}`;
};

/** "2023-2024" -> "2023-24" */
export const shortSeason = (slug: string) => slug.replace(/^(\d{4})-\d{2}(\d{2})$/, "$1-$2");
