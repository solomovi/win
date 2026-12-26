export const modes = ["ידני", "מצלמה", "סרטון"];
export const defaults = {
  duration: 30,
  step: 5,
  percent: 7.5,
  delay: 5,
  sound: true,
};
export type Config = typeof defaults;
export const blank = {
  name: "",
  age: "",
  gender: "",
  height: "",
  mass: "",
  level: "",
};
export type Person = typeof blank;
export const form = {
  ...blank,
  load: "",
  distance: "",
  device: "",
  notes: "",
  number: "1",
  date: "",
  mode: 0,
};
export type Entry = typeof form;
export type Test = Entry &
  Config & {
    id: string;
    events: number[];
    raw: number[];
    issues: number[];
    frames: number;
    start: number;
  };
export const now = () => {
  let d = new Date();
  return new Date(+d - d.getTimezoneOffset() * 60000)
    .toISOString()
    .slice(0, 16);
};
export const fmt = (n: number | null, places = 1) =>
  n == null ? "—" : String(+n.toFixed(places));
export const dateStr = (s: string) =>
  new Date(s).toLocaleString("he-IL", {
    day: "2-digit",
    month: "2-digit",
    year: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  });
export function stats(t: Test) {
  const { duration, step, events, mass, load, distance } = t;
  const energy = +load > 0 && +distance > 0 ? +load * 9.81 * +distance : null;
  const rows = Array.from(
    { length: Math.ceil(duration / step - 1e-9) },
    (_, i) => {
      const from = i * step,
        to = Math.min(duration, from + step),
        size = to - from;
      const count = events.filter((x) => x > from && x <= to).length;
      return {
        from,
        to,
        count,
        rpm: (count * 60) / size,
        power: energy === null ? null : (energy * count) / size,
      };
    },
  );
  const peak = Math.max(...rows.map((x) => x.rpm)),
    low = Math.min(...rows.map((x) => x.rpm));
  const avg = (events.length * 60) / duration,
    drop = peak ? ((peak - low) * 100) / peak : null;
  const W = (rpm: number) => (energy == null ? null : (energy * rpm) / 60);
  const rel = (rpm: number) =>
    energy && +mass > 0 ? (energy * rpm) / (60 * +mass) : null;
  return {
    rows,
    peak,
    low,
    avg,
    drop,
    maxW: W(peak),
    minW: W(low),
    meanW: W(avg),
    relMax: rel(peak),
    relMean: rel(avg),
    work: energy == null ? null : energy * events.length,
    fi: energy ? drop : null,
    best: rows.filter((x) => x.rpm === peak).map((r) => r.from / step + 1),
  };
}
export function metrics(t: Test) {
  const s = stats(t);
  return [
    ["סיבובים", t.events.length, ""],
    ["סל״ד ממוצע", s.avg, "RPM"],
    ["שיא סל״ד", s.peak, "RPM"],
    ["סל״ד מינימלי", s.low, "RPM"],
    ["ירידה בקצב", s.drop, "%"],
    ["הספק שיא", s.maxW, "W"],
    ["הספק ממוצע", s.meanW, "W"],
    ["הספק מינימלי", s.minW, "W"],
    ["שיא יחסי", s.relMax, "W/kg"],
    ["ממוצע יחסי", s.relMean, "W/kg"],
    ["מדד עייפות", s.fi, "%"],
    ["עבודה כוללת", s.work, "J"],
  ] as [string, number | null, string][];
}
export function group(tests: Test[]) {
  return metrics(tests[0]).map(([label, _, unit], i) => {
    const nums = tests.map((t) => metrics(t)[i][1]).filter((x) => x != null);
    const mean = nums.reduce((a, b) => a + b, 0) / nums.length;
    const sd =
      nums.length < 2
        ? null
        : Math.sqrt(
            nums.reduce((a, b) => a + (b - mean) ** 2, 0) / (nums.length - 1),
          );
    return [label, unit, nums.length, nums.length ? mean : null, sd] as const;
  });
}
