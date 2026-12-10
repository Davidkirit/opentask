export function shortAddr(a: string): string {
  return a.length > 14 ? `${a.slice(0, 7)}…${a.slice(-4)}` : a;
}

export function fmtDate(unix: number): string {
  if (!unix) return "—";
  return new Date(unix * 1000).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
}

// "in 4 days", "2 days ago", relative to `now` (unix seconds).
export function relDays(unix: number, now: number): string {
  const d = Math.round((unix - now) / 86400);
  if (d === 0) return "today";
  return d > 0 ? `in ${d} day${d === 1 ? "" : "s"}` : `${-d} day${d === -1 ? "" : "s"} ago`;
}

export function nowUnix(): number {
  return Math.floor(Date.now() / 1000);
}
