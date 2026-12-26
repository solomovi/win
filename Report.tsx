import { useState } from "react";
import {
  FileSpreadsheet,
  FileText,
  Printer,
  Trash2,
  RotateCcw,
} from "lucide-react";
import { fmt, stats, metrics, group, modes, dateStr, type Test } from "./model";
import { download } from "./download";
import { EditEvents } from "./Measure";
function Graph({
  title,
  points,
  bars = false,
}: {
  title: string;
  points: number[];
  bars?: boolean;
}) {
  const [focus, set] = useState<number | null>(null);
  const top = Math.max(...points, 1),
    dx = 500 / points.length,
    x = (i: number) => 50 + (i + 0.5) * dx,
    y = (v: number) => 155 - (v / top) * 130;
  return (
    <div className="graph">
      <div className="row">
        <h3>{title}</h3>
        <small>
          {focus != null
            ? "מקטע " + (focus + 1) + " · " + fmt(points[focus], 2)
            : "לפי מקטע"}
        </small>
      </div>
      <svg
        viewBox="0 0 565 188"
        direction="ltr"
        role="img"
        aria-label={title}
        onMouseLeave={() => set(null)}
      >
        {[0, 0.25, 0.5, 0.75, 1].map((f) => (
          <g key={f}>
            <path d={"M48 " + y(f * top) + "h504"} stroke="var(--line)" />
            <text x="41" textAnchor="end" y={y(f * top) + 5}>
              {fmt(f * top)}
            </text>
          </g>
        ))}
        {!bars && (
          <polyline
            fill="none"
            stroke="var(--accent)"
            strokeWidth="3"
            points={points.map((v, i) => x(i) + "," + y(v)).join(" ")}
          />
        )}
        {points.map((v, i) => (
          <g
            key={i}
            onPointerEnter={() => set(i)}
            onClick={() => set(i)}
            onFocus={() => set(i)}
            tabIndex={0}
          >
            {bars ? (
              <rect
                x={x(i) - dx * 0.31}
                y={y(v)}
                width={dx * 0.62}
                height={155 - y(v)}
                fill={focus === i ? "#457ef7" : "#1ac1ae"}
                rx="3"
              />
            ) : (
              <circle
                cx={x(i)}
                cy={y(v)}
                r={focus === i ? 7 : Math.min(dx * 0.4, 4.5)}
                fill="var(--accent)"
              />
            )}
            {i % Math.ceil(points.length / 15) === 0 && (
              <text x={x(i)} textAnchor="middle" y="177">
                {i + 1}
              </text>
            )}
            <rect x={x(i) - dx / 2} width={dx} height="180" fill="transparent">
              <title>
                מקטע {i + 1} · {fmt(v, 3)}
              </title>
            </rect>
          </g>
        ))}
      </svg>
    </div>
  );
}
function Details({
  test: t,
  update,
  remove,
}: {
  test: Test;
  update: (t: Test) => void;
  remove: (id: string) => void;
}) {
  const s = stats(t);
  const edited = t.raw.join() !== t.events.join();
  return (
    <section className="panel padded result">
      <div className="row wrap">
        <h2>
          {t.name} · מבחן {t.number}
        </h2>
        <bdi>{dateStr(t.date)}</bdi>
      </div>
      <p>
        {[
          modes[t.mode],
          t.duration + " שניות",
          "מקטעים של " + t.step + " שניות",
          t.age && "גיל " + t.age,
          t.gender,
          t.level && "פעילות " + t.level,
          t.mass && t.mass + " ק״ג",
          t.height && t.height + " ס״מ",
          t.device,
          t.load && t.load + " kgf",
          t.distance && t.distance + " מ׳ לסיבוב",
          t.frames && t.frames + " פריימים",
          t.mode === 2 && "התחלה בשנייה " + fmt(t.start, 3),
          edited && "הספירה נערכה",
        ]
          .filter(Boolean)
          .join(" · ")}
      </p>
      {t.notes && <p>{t.notes}</p>}
      {t.issues.length > 0 && (
        <p className="warning">
          נמצא אובדן מעקב. יש לאמת את הספירה סביב הזמנים הבאים בשניות מתחילת
          המבחן · {t.issues.map((v) => fmt(v, 3)).join(", ")}
        </p>
      )}
      <div className="resultsGrid">
        {metrics(t)
          .filter((x, i) => i < 5 || x[1] != null)
          .map(([k, v, u]) => (
            <div key={k}>
              {k}
              <strong dir="ltr">
                {fmt(v, 2)} <small>{u}</small>
              </strong>
            </div>
          ))}
      </div>
      {s.maxW == null && (
        <p>חישוב הספק דורש נתוני עומס ומרחק אפקטיבי לסיבוב.</p>
      )}
      {t.duration % t.step !== 0 && (
        <p className="warning">
          המקטע האחרון קצר יותר. השוואת ערכי הסל״ד וההספק בין מקטעים עלולה להיות
          מושפעת מאורכו.
        </p>
      )}
      <div className="charts">
        <Graph title="סיבובים" points={s.rows.map((r) => r.count)} bars />
        <Graph title="קצב דיווש (RPM)" points={s.rows.map((r) => r.rpm)} />
        {s.maxW != null && (
          <Graph title="הספק (W)" points={s.rows.map((r) => r.power!)} />
        )}
        {s.peak > 0 && (
          <Graph
            title="ירידה מקצב השיא (%)"
            points={s.rows.map((r) => (100 * (s.peak - r.rpm)) / s.peak)}
          />
        )}
      </div>
      <h3>פירוט מקטעים</h3>
      <div className="scroll">
        <table>
          <thead>
            <tr>
              {[
                "מקטע",
                "זמן (שניות)",
                "סיבובים",
                "סל״ד",
                "הספק (W)",
                "קצב יחסי",
              ].map((k) => (
                <th key={k}>{k}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {s.rows.map((r, i) => (
              <tr key={i}>
                <td>{i + 1}</td>
                <td dir="ltr">
                  {r.from} – {fmt(r.to, 3)}
                </td>
                <td>{r.count}</td>
                <td>{fmt(r.rpm, 2)}</td>
                <td>{fmt(r.power, 2)}</td>
                <td>
                  {s.low === s.peak
                    ? "אחיד"
                    : r.rpm === s.peak
                      ? "הגבוה ביותר"
                      : r.rpm === s.low
                        ? "הנמוך ביותר"
                        : "—"}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p>
        סיבוב נכלל במקטע שבו הושלם. סיבוב בדיוק בגבול בין מקטעים משויך למקטע
        המסתיים. השיא והמינימום מחושבים לפי ממוצעי המקטעים.
      </p>
      <div className="noPrint">
        <EditEvents
          duration={t.duration}
          events={t.events}
          set={(events) => update({ ...t, events })}
        />
        <div className="row wrap">
          {edited && (
            <button
              className="text"
              onClick={() => update({ ...t, events: [...t.raw] })}
            >
              <RotateCcw />
              שחזור הספירה המקורית ({t.raw.length})
            </button>
          )}
          <button className="text danger" onClick={() => remove(t.id)}>
            <Trash2 />
            מחיקת מבחן
          </button>
        </div>
      </div>
      <p className="printOnly">
        זמני השלמת סיבוב בשניות · {t.events.map((x) => fmt(x, 4)).join(", ")}
      </p>
      {edited && (
        <p className="printOnly">
          זמנים מקוריים · {t.raw.map((x) => fmt(x, 4)).join(", ")}
        </p>
      )}
    </section>
  );
}
export default function Report({
  tests,
  update,
  remove,
}: {
  tests: Test[];
  update: (t: Test) => void;
  remove: (id: string) => void;
}) {
  return (
    <div className="report">
      <h1 className="printOnly">Wingate Analyzer · דוח מבחנים</h1>
      <div className="actions wrap noPrint">
        <button className="outline" onClick={() => download(tests, true)}>
          <FileSpreadsheet />
          Excel
        </button>
        <button className="outline" onClick={() => download(tests, false)}>
          <FileText />
          CSV
        </button>
        <button className="outline" onClick={() => window.print()}>
          <Printer />
          הדפסה / PDF
        </button>
      </div>
      {tests.length > 1 && (
        <section className="panel padded">
          <h2>השוואת ביצועים · {tests.length} מבחנים</h2>
          {tests.some(
            (t) => t.step !== tests[0].step || t.duration !== tests[0].duration,
          ) && (
            <p className="warning">
              משכי המבחנים או המקטעים שונים. התוצאות אינן בהכרח בנות השוואה.
            </p>
          )}
          <div className="scroll">
            <table>
              <thead>
                <tr>
                  <th>מדד</th>
                  {tests.map((t) => (
                    <th key={t.id}>
                      {t.name} · {t.number}
                      <br />
                      <bdi>{dateStr(t.date)}</bdi>
                    </th>
                  ))}
                  <th>ממוצע</th>
                  <th>סטיית תקן</th>
                  <th>n</th>
                </tr>
              </thead>
              <tbody>
                {group(tests).map(([k, u, n, avg, sd], i) =>
                  n ? (
                    <tr key={k}>
                      <td>
                        {k} {u}
                      </td>
                      {tests.map((t) => (
                        <td key={t.id}>{fmt(metrics(t)[i][1], 2)}</td>
                      ))}
                      <td>{fmt(avg, 2)}</td>
                      <td>{fmt(sd, 2)}</td>
                      <td>{n}</td>
                    </tr>
                  ) : null,
                )}
              </tbody>
            </table>
          </div>
          <p>סטיית התקן מדגמית. מדידות חסרות אינן נכללות בחישוב.</p>
        </section>
      )}
      {tests.map((t) => (
        <Details key={t.id} test={t} update={update} remove={remove} />
      ))}
    </div>
  );
}
