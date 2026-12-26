import { useState, useEffect, type FormEvent } from "react";
import { createRoot } from "react-dom/client";
import {
  LayoutDashboard,
  Timer,
  Video,
  Users,
  ChartColumn,
  Settings,
  Moon,
  Sun,
  Plus,
  Upload,
  ArrowLeft,
  ArrowRight,
  SlidersHorizontal,
  Layers,
  Weight,
  Gauge,
  Zap,
  ShieldCheck,
  X,
  Search,
  Trash2,
  Pencil,
  ChevronLeft,
  Check,
  Activity,
  ClipboardList,
  Download,
} from "lucide-react";
import {
  blank,
  defaults,
  stats,
  form,
  now,
  fmt,
  dateStr,
  modes,
  type Test,
  type Person,
  type Config,
  type Entry,
} from "./model";
import Drive from "./Drive";
import Measure from "./Measure";
import Report from "./Report";
import "./style.css";

const nav = ["לוח בקרה", "מבחן חדש", "ניתוח סרטון", "נסיינים", "תוצאות"];
const icons = [LayoutDashboard, Timer, Video, Users, ChartColumn];
const titles = [
  "לוח בקרה",
  "מבחן חדש",
  "ניתוח סרטון",
  "מאגר נסיינים",
  "תוצאות והשוואות",
];
function useStored<T>(key: string, initial: T) {
  const [value, set] = useState<T>(() => {
    try {
      return JSON.parse(localStorage.getItem("wa-" + key) ?? "null") ?? initial;
    } catch {
      return initial;
    }
  });
  useEffect(() => {
    try {
      localStorage.setItem("wa-" + key, JSON.stringify(value));
    } catch {
      document.body.classList.add("storageError");
    }
  }, [value]);
  return [value, set] as const;
}
function Empty({
  start,
  people = false,
}: {
  start: () => void;
  people?: boolean;
}) {
  return (
    <div className="empty">
      <svg width="108" height="86" viewBox="0 0 108 86" fill="none">
        <circle cx="54" cy="44" r="39" fill="var(--tint)" />
        <path
          d="M12 31h9m-4-4v8M86 63h8m-4-4v8M90 17h6m-3-3v6"
          stroke="#50d0c5"
          strokeWidth="2"
          strokeLinecap="round"
        />
        <rect
          x="29"
          y="13"
          width="49"
          height="61"
          rx="7"
          transform="rotate(-9 54 44)"
          fill="#aeece5"
          stroke="#76dacf"
          strokeWidth="1.5"
        />
        <rect
          x="34"
          y="14"
          width="46"
          height="59"
          rx="6"
          fill="var(--panel)"
          stroke="#1ab8ad"
          strokeWidth="2"
        />
        <rect
          x="47"
          y="10"
          width="20"
          height="9"
          rx="3"
          fill="#b1f0e8"
          stroke="#1ab8ad"
          strokeWidth="2"
        />
        <path
          d="M41 42h7l5-10 6 17 5-11 3 4h6"
          stroke="#10b1a5"
          strokeWidth="2.5"
          strokeLinejoin="round"
          strokeLinecap="round"
        />
        <path
          d="M43 56h27m-27 7h19"
          stroke="#abdbda"
          strokeWidth="3"
          strokeLinecap="round"
        />
      </svg>
      <h3>{people ? "עדיין אין נסיינים" : "עדיין אין מבחנים"}</h3>
      <p>
        {people
          ? "הוסיפו נסיין או התחילו מבחן חדש"
          : "תוצאות המבחנים שלכם יופיעו כאן"}
      </p>
      <button className="text" onClick={start}>
        <Plus />
        {people ? "הוספת נסיין" : "התחלת מבחן ראשון"}
      </button>
    </div>
  );
}
function PersonFields({
  data,
  patch,
  people = [],
  editing = false,
}: {
  data: Person;
  patch: (a: Partial<Person>) => void;
  people?: Person[];
  editing?: boolean;
}) {
  return (
    <>
      <label>
        שם או קוד נסיין
        <input
          required
          readOnly={editing}
          maxLength={80}
          list="people"
          placeholder="לדוגמה, P-001"
          value={data.name}
          onChange={(e) =>
            patch(
              people.find((p) => p.name === e.target.value) ?? {
                name: e.target.value,
              },
            )
          }
        />
        <datalist id="people">
          {people.map((p) => (
            <option key={p.name}>{p.name}</option>
          ))}
        </datalist>
      </label>
      <label>
        משקל (ק״ג)
        <input
          type="number"
          min="1"
          step="any"
          value={data.mass}
          onChange={(e) => patch({ mass: e.target.value })}
          placeholder="אופציונלי"
        />
      </label>
      <label>
        גיל
        <input
          type="number"
          min="1"
          max="130"
          value={data.age}
          onChange={(e) => patch({ age: e.target.value })}
        />
      </label>
      <label>
        מין
        <select
          value={data.gender}
          onChange={(e) => patch({ gender: e.target.value })}
        >
          <option value="">ללא ציון</option>
          <option>נקבה</option>
          <option>זכר</option>
          <option>אחר</option>
        </select>
      </label>
      <label>
        גובה (ס״מ)
        <input
          type="number"
          min="1"
          step="any"
          value={data.height}
          onChange={(e) => patch({ height: e.target.value })}
        />
      </label>
      <label>
        רמת פעילות
        <select
          value={data.level}
          onChange={(e) => patch({ level: e.target.value })}
        >
          <option value="">ללא ציון</option>
          <option>נמוכה</option>
          <option>בינונית</option>
          <option>גבוהה</option>
          <option>תחרותית</option>
        </select>
      </label>
    </>
  );
}
function Setup({
  entry,
  config,
  people,
  begin,
  settings,
  change,
  tests,
}: {
  entry: Entry;
  config: Config;
  people: Person[];
  tests: Test[];
  begin: (e: Entry) => void;
  settings: () => void;
  change: (m: number) => void;
}) {
  const [data, set] = useState(entry),
    [auto, setAuto] = useState(false);
  function patch(a: Partial<Entry>) {
    if (a.name != null) {
      const prev = tests.filter((t) => t.name === a.name!.trim());
      a.number = String(1 + Math.max(0, ...prev.map((t) => +t.number)));
      if (
        data.name !== a.name &&
        people.some((p) => p.name === data.name) &&
        !people.some((p) => p.name === a.name)
      )
        a = { ...blank, ...a };
    }
    set({ ...data, ...a });
  }
  const load = auto
    ? +data.mass
      ? String(+((+data.mass * config.percent) / 100).toFixed(4))
      : ""
    : data.load;
  return (
    <form
      className="panel padded"
      onSubmit={(e) => {
        e.preventDefault();
        if (data.name.trim()) begin({ ...data, load, name: data.name.trim() });
      }}
    >
      <h2>שיטת מדידה</h2>
      <div className="choices">
        {[Timer, Video, Upload].map((Icon, i) => (
          <button
            key={i}
            type="button"
            aria-pressed={data.mode === i}
            onClick={() => {
              patch({ mode: i });
              change(i);
            }}
          >
            <Icon />
            <span>{["ספירה ידנית", "מצלמה בזמן אמת", "העלאת סרטון"][i]}</span>
            {data.mode === i && <Check />}
          </button>
        ))}
      </div>
      <p>
        {
          [
            "לחצו על מקש הרווח או על כפתור הספירה בכל פעם שהדוושה משלימה סיבוב מלא.",
            "מקמו את המצלמה מול צד האופניים והצמידו מדבקה צבעונית בולטת לזרוע אחת של הקראנק.",
            "הכינו סרטון MP4 או MOV עם סמן צבעוני על זרוע אחת של הקראנק. הסרטון יעובד מקומית.",
          ][data.mode]
        }
      </p>
      <hr />
      <h2>פרטי הנסיין</h2>
      <div className="fields">
        <PersonFields data={data} patch={patch} people={people} />
      </div>
      <hr />
      <h2>פרטי המבחן</h2>
      <div className="fields">
        <label>
          תאריך ושעה
          <input
            required
            type="datetime-local"
            value={data.date}
            onChange={(e) => patch({ date: e.target.value })}
          />
        </label>
        <label>
          מספר מבחן
          <input
            required
            type="number"
            min="1"
            value={data.number}
            onChange={(e) => patch({ number: e.target.value })}
          />
        </label>
        <label>
          דגם הארגומטר
          <input
            value={data.device}
            onChange={(e) => patch({ device: e.target.value })}
          />
        </label>
        <label>
          עומס (kgf)
          <input
            type="number"
            placeholder="אופציונלי"
            step="any"
            min=".0001"
            value={load}
            readOnly={auto}
            onChange={(e) => patch({ load: e.target.value })}
          />
          <span>
            <input
              type="checkbox"
              checked={auto}
              onChange={(e) => setAuto(e.target.checked)}
            />
            חישוב לפי {config.percent}% ממשקל הגוף
          </span>
        </label>
        <label>
          מרחק אפקטיבי לסיבוב (מ׳)
          <input
            type="number"
            step="any"
            min=".0001"
            placeholder="לפי כיול הארגומטר"
            value={data.distance}
            onChange={(e) => patch({ distance: e.target.value })}
          />
        </label>
        <label>
          הערות
          <input
            value={data.notes}
            onChange={(e) => patch({ notes: e.target.value })}
          />
        </label>
      </div>
      <p>
        לחישוב הספק יש להזין עומס קבוע ומרחק אפקטיבי לסיבוב דוושה לפי הוראות
        היצרן.
      </p>
      <hr />
      <div className="row wrap">
        <button type="button" className="text" onClick={settings}>
          <SlidersHorizontal />
          {config.duration} שניות · מקטעים של {config.step} שניות
        </button>
        <button disabled={!data.name.trim()} className="primary">
          {["המשך למדידה", "המשך לכיול", "המשך לבחירת סרטון"][data.mode]}
          <ArrowLeft />
        </button>
      </div>
    </form>
  );
}
function App() {
  const [page, setPage] = useState(0),
    [config, setConfig] = useStored("config", defaults),
    [dark, setDark] = useStored("dark", false);
  const [tests, setTests] = useStored<Test[]>("tests", []),
    [people, setPeople] = useStored<Person[]>("people", []);
  const [formId, newForm] = useState(0);
  const [modal, setModal] = useState(""),
    [person, setPerson] = useState(blank),
    [draft, setDraft] = useState(config);
  const [revision, restart] = useState(0);
  const [entry, setEntry] = useState(form),
    [running, setRunning] = useState(false),
    [selected, pick] = useState<string[]>([]),
    [view, setView] = useState(false);
  const [search, filter] = useState(""),
    [mode, filterMode] = useState(""),
    [level, setLevel] = useState(""),
    [gender, setGender] = useState(""),
    [exact, setExact] = useState("");
  const matching = tests.filter(
    (t) =>
      (!exact || t.name === exact) &&
      [t.name, t.device, t.date, t.notes]
        .join(" ")
        .toLowerCase()
        .includes(search.toLowerCase()) &&
      (!mode || modes[t.mode] === mode),
  );
  const records = tests.filter((t) => selected.includes(t.id));
  const report = view && records.length > 0;
  function go(i: number, p?: Person) {
    if (running && !confirm("לצאת מהמדידה? הנתונים שטרם נשמרו יאבדו.")) return;
    restart((n) => n + 1);
    setRunning(false);
    setPage(i);
    setView(false);
    pick([]);
    filter("");
    filterMode("");
    setLevel("");
    setGender("");
    setExact("");
    setEntry({
      ...form,
      ...p,
      number: String(
        1 +
          Math.max(
            0,
            ...tests.filter((t) => t.name === p?.name).map((t) => +t.number),
          ),
      ),
      mode: i === 2 ? 2 : 0,
      date: now(),
    });
    window.scrollTo(0, 0);
  }
  function settings() {
    setDraft(config);
    setModal("הגדרות המבחן");
  }
  function add() {
    setPerson(blank);
    setModal("הוספת נסיין");
  }
  function upsert(p: Person) {
    const { name, age, mass, height, gender, level } = p;
    setPeople([
      { name, age, mass, height, gender, level },
      ...people.filter((a) => a.name !== name),
    ]);
  }
  function show(ids: string[]) {
    setPage(4);
    setRunning(false);
    pick(ids);
    setView(true);
    window.scrollTo(0, 0);
  }
  function save(t: Test) {
    setTests([t, ...tests]);
    upsert(t);
    show([t.id]);
  }
  function submit(e: FormEvent) {
    e.preventDefault();
    if (modal.includes("נסיין")) {
      if (!person.name.trim()) return;
      upsert({ ...person, name: person.name.trim() });
    } else setConfig(draft);
    setModal("");
  }
  const aggregates = tests.map(stats),
    max = (arr: number[]) => (arr.length ? fmt(Math.max(...arr)) : "—");
  const data = [
    ["סה״כ מבחנים", tests.length, "", ClipboardList],
    ["נסיינים", people.length, "", Users],
    [
      "שיא הספק",
      max(aggregates.flatMap((s) => (s.maxW == null ? [] : [s.maxW]))),
      "W",
      Zap,
    ],
    ["שיא קצב דיווש", max(aggregates.map((s) => s.peak)), "RPM", Gauge],
  ] as const;
  function table(list: Test[], check = false) {
    return (
      <div className="scroll">
        <table>
          <thead>
            <tr>
              {check && <th>השוואה</th>}
              <th>נסיין</th>
              <th>תאריך ושעה</th>
              <th>סיבובים</th>
              <th>סל״ד ממוצע</th>
              {check && (
                <>
                  <th>שיטה</th>
                  <th>מספר מבחן</th>
                </>
              )}
              <th />
            </tr>
          </thead>
          <tbody>
            {list.map((t) => (
              <tr key={t.id} onClick={() => show([t.id])}>
                {check && (
                  <td onClick={(e) => e.stopPropagation()}>
                    <input
                      type="checkbox"
                      aria-label={"בחירת מבחן " + t.name}
                      checked={selected.includes(t.id)}
                      onChange={(e) =>
                        pick(
                          e.target.checked
                            ? [...selected, t.id]
                            : selected.filter((x) => x !== t.id),
                        )
                      }
                    />
                  </td>
                )}
                <td>
                  <strong>{t.name}</strong>
                </td>
                <td dir="ltr">{dateStr(t.date)}</td>
                <td>{t.events.length}</td>
                <td>{fmt(stats(t).avg)}</td>
                {check && (
                  <>
                    <td>{modes[t.mode]}</td>
                    <td>{t.number}</td>
                  </>
                )}
                <td>
                  <button className="text" aria-label="הצגת תוצאות">
                    <ChevronLeft />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
  }
  return (
    <div className={dark ? "app dark" : "app"}>
      <header>
        <div className="container bar">
          <button className="brand" onClick={() => go(0)} dir="ltr">
            <svg viewBox="0 0 44 34" width="43" fill="currentColor">
              <path d="M0 5h8l5 15L24 3h9L15 32H9z" />
              <path d="M20 32 37 5h7L27 32z" opacity=".75" />
            </svg>
            <span>
              Wingate<span> Analyzer</span>
            </span>
          </button>
          <nav>
            {nav.map((n, i) => {
              const Icon = icons[i];
              return (
                <button
                  key={i}
                  className={page === i ? "active" : ""}
                  onClick={() => go(i)}
                >
                  <Icon />
                  {n}
                </button>
              );
            })}
          </nav>
          <div className="tools">
            <button
              title="הגדרות"
              className="square"
              disabled={running}
              onClick={settings}
            >
              <Settings />
            </button>
            <button
              className="square"
              title={dark ? "מצב בהיר" : "מצב כהה"}
              onClick={() => setDark(!dark)}
            >
              {dark ? <Sun /> : <Moon />}
            </button>
          </div>
        </div>
      </header>
      <main className="container">
        <div className="error storage">
          לא ניתן לשמור בדפדפן זה. יש לייצא את הנתונים לפני סגירה.
        </div>
        {page === 0 ? (
          <>
            <section className="hero">
              <Drive />
              <div className="intro">
                <div className="kicker">
                  <i /> WINGATE ANAEROBIC TEST
                </div>
                <h1>מבחן ווינגייט</h1>
                <p>ספירת סיבובי דוושות וניתוח ביצועים אנאירוביים בזמן אמת</p>
                <div className="actions">
                  <button onClick={() => go(1)} className="primary">
                    <Plus />
                    מבחן חדש
                  </button>
                  <button className="glass" onClick={() => go(2)}>
                    <Upload />
                    ניתוח סרטון
                  </button>
                </div>
              </div>
            </section>
            <div className="metrics">
              {data.map(([label, num, unit, Icon], i) => (
                <article className={"panel metric c" + i} key={label}>
                  <div className="tile">
                    <Icon />
                  </div>
                  <div>
                    <p>{label}</p>
                    <b dir="ltr">
                      {num}
                      <small>{unit}</small>
                    </b>
                  </div>
                </article>
              ))}
            </div>
            <div className="panels">
              <section className="panel recent">
                <div className="row heading">
                  <h2>מבחנים אחרונים</h2>
                  <button className="text" onClick={() => go(4)}>
                    לכל התוצאות
                    <ArrowLeft />
                  </button>
                </div>
                {tests.length ? (
                  table(tests.slice(0, 4))
                ) : (
                  <Empty start={() => go(1)} />
                )}
              </section>
              <section className="panel protocol">
                <div className="row heading">
                  <h2>פרוטוקול המבחן</h2>
                  <button className="text" onClick={settings}>
                    <Pencil />
                    עריכה
                  </button>
                </div>
                <div className="specs">
                  {[
                    [Timer, "משך המבחן", config.duration + " שניות"],
                    [Layers, "אורך מקטע", config.step + " שניות"],
                    [Weight, "עומס התנגדות", config.percent + "% ממשקל הגוף"],
                  ].map(([Icon, label, val]: any) => (
                    <div key={label} className="row">
                      <span>
                        <Icon />
                        {label}
                      </span>
                      <strong>{val}</strong>
                    </div>
                  ))}
                  <div className="segments" dir="ltr">
                    {Array.from(
                      { length: Math.ceil(config.duration / config.step) },
                      (_, i) => (
                        <i
                          key={i}
                          style={{
                            flex: Math.min(
                              config.duration - i * config.step,
                              config.step,
                            ),
                          }}
                        />
                      ),
                    )}
                  </div>
                  <div className="scale row" dir="ltr">
                    <span>0s</span>
                    <span>
                      {Math.ceil(config.duration / config.step)} מקטעים
                    </span>
                    <span>{config.duration}s</span>
                  </div>
                </div>
              </section>
            </div>
          </>
        ) : (
          <>
            <div className="row pageTitle noPrint">
              <h1>
                {report
                  ? records.length > 1
                    ? "השוואת מבחנים"
                    : "תוצאות המבחן"
                  : titles[page]}
              </h1>
              {page === 3 ? (
                <button className="primary" onClick={add}>
                  <Plus />
                  הוספת נסיין
                </button>
              ) : (
                <button
                  className="outline"
                  onClick={() =>
                    report
                      ? setView(false)
                      : running
                        ? confirm("לחזור להגדרה ולבטל את המדידה?") &&
                          setRunning(false)
                        : go(0)
                  }
                >
                  <ArrowRight />
                  {report ? "לתוצאות" : "חזרה"}
                </button>
              )}
            </div>
            {(page === 1 || page === 2) &&
              (running ? (
                <Measure entry={entry} config={config} save={save} />
              ) : (
                <Setup
                  tests={tests}
                  key={revision}
                  entry={entry}
                  config={config}
                  people={people}
                  begin={(e) => {
                    setEntry(e);
                    setRunning(true);
                    window.scrollTo(0, 0);
                  }}
                  change={(i) => setPage(i === 2 ? 2 : 1)}
                  settings={settings}
                />
              ))}
            {page === 3 && (
              <section className="panel padded">
                <div className="filters">
                  <label>
                    <Search />
                    <input
                      placeholder="חיפוש נסיין"
                      value={search}
                      onChange={(e) => filter(e.target.value)}
                    />
                  </label>
                  <select
                    value={level}
                    onChange={(e) => setLevel(e.target.value)}
                  >
                    <option value="">כל רמות הפעילות</option>
                    <option>נמוכה</option>
                    <option>בינונית</option>
                    <option>גבוהה</option>
                    <option>תחרותית</option>
                  </select>
                  <select
                    value={gender}
                    onChange={(e) => setGender(e.target.value)}
                  >
                    <option value="">כל המינים</option>
                    <option>נקבה</option>
                    <option>זכר</option>
                    <option>אחר</option>
                  </select>
                </div>
                {!people.length ? (
                  <Empty people start={add} />
                ) : (
                  people
                    .filter(
                      (p) =>
                        p.name.toLowerCase().includes(search.toLowerCase()) &&
                        (!level || p.level === level) &&
                        (!gender || gender === p.gender),
                    )
                    .map((p) => (
                      <div className="row person wrap" key={p.name}>
                        <div>
                          <h3>{p.name}</h3>
                          <p>
                            {[
                              p.age && "גיל " + p.age,
                              p.mass && p.mass + " ק״ג",
                              p.level,
                            ]
                              .filter(Boolean)
                              .join(" · ")}
                          </p>
                        </div>
                        <div className="actions wrap">
                          <button
                            className="text"
                            onClick={() => {
                              go(4);
                              setExact(p.name);
                            }}
                          >
                            מבחנים (
                            {tests.filter((t) => t.name === p.name).length})
                          </button>
                          <button className="outline" onClick={() => go(1, p)}>
                            <Plus />
                            מבחן חדש
                          </button>
                          <button
                            title="עריכת נסיין"
                            onClick={() => {
                              setPerson(p);
                              setModal("עריכת נסיין");
                            }}
                          >
                            <Pencil />
                          </button>
                          <button
                            title="מחיקת נסיין"
                            onClick={() => {
                              if (
                                confirm(
                                  "למחוק את " +
                                    p.name +
                                    " ואת כל המבחנים שלו לצמיתות?",
                                )
                              ) {
                                setPeople(people.filter((x) => x !== p));
                                setTests(
                                  tests.filter((x) => x.name !== p.name),
                                );
                              }
                            }}
                          >
                            <Trash2 />
                          </button>
                        </div>
                      </div>
                    ))
                )}
              </section>
            )}
            {page === 4 &&
              (report ? (
                <Report
                  tests={records}
                  update={(t) =>
                    setTests(tests.map((x) => (x.id === t.id ? t : x)))
                  }
                  remove={(id) => {
                    if (confirm("למחוק את המבחן לצמיתות?")) {
                      setTests(tests.filter((t) => t.id !== id));
                      setView(false);
                      pick([]);
                    }
                  }}
                />
              ) : (
                <div className="panel padded">
                  <div className="filters">
                    <label>
                      <Search />
                      <input
                        placeholder="חיפוש לפי שם, תאריך או דגם"
                        value={search}
                        onChange={(e) => filter(e.target.value)}
                      />
                    </label>
                    {exact && (
                      <button className="outline" onClick={() => setExact("")}>
                        {exact}
                        <X />
                      </button>
                    )}
                    <select
                      value={mode}
                      onChange={(e) => filterMode(e.target.value)}
                    >
                      <option value="">כל שיטות המדידה</option>
                      {modes.map((m) => (
                        <option key={m}>{m}</option>
                      ))}
                    </select>
                    <button
                      className="primary"
                      disabled={selected.length < 2}
                      onClick={() => show(selected)}
                    >
                      <Activity />
                      השוואה ({selected.length})
                    </button>
                  </div>
                  {matching.length ? (
                    table(matching, true)
                  ) : tests.length ? (
                    <p>לא נמצאו מבחנים מתאימים</p>
                  ) : (
                    <Empty start={() => go(1)} />
                  )}
                </div>
              ))}
          </>
        )}
      </main>
      <footer>
        <ShieldCheck />
        הנתונים נשמרים בדפדפן זה בלבד
      </footer>
      {modal && (
        <div
          className="overlay"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) setModal("");
          }}
        >
          <form
            role="dialog"
            className="panel padded modal"
            onSubmit={submit}
            onKeyDown={(e) => {
              if (e.key === "Escape") setModal("");
            }}
          >
            <div className="row">
              <h2>{modal}</h2>
              <button
                type="button"
                aria-label="סגירה"
                onClick={() => setModal("")}
              >
                <X />
              </button>
            </div>
            <hr />
            {modal.includes("נסיין") ? (
              <div className="fields">
                <PersonFields
                  editing={modal.includes("עריכת")}
                  data={person}
                  patch={(p) => setPerson({ ...person, ...p })}
                />
              </div>
            ) : (
              <>
                <div className="fields">
                  {(["duration", "step", "percent", "delay"] as const).map(
                    (k, i) => (
                      <label key={formId + k}>
                        {
                          [
                            "משך המבחן (שניות)",
                            "אורך מקטע (שניות)",
                            "עומס ממשקל הגוף (%)",
                            "ספירה לאחור (שניות)",
                          ][i]
                        }
                        <input
                          required
                          type="number"
                          min={i === 3 ? 0 : i === 2 ? 0.01 : 1}
                          step={i === 2 ? 0.01 : 1}
                          max={[600, draft.duration, 100, 60][i]}
                          defaultValue={draft[k]}
                          onChange={(e) =>
                            setDraft({ ...draft, [k]: +e.target.value })
                          }
                        />
                      </label>
                    ),
                  )}
                </div>
                <label>
                  <span>
                    <input
                      type="checkbox"
                      checked={draft.sound}
                      onChange={(e) =>
                        setDraft({ ...draft, sound: e.target.checked })
                      }
                    />
                    צלילים בתחילת המבחן, במעברי מקטעים ובסיום
                  </span>
                </label>
                {draft.duration % draft.step > 0 && (
                  <p>המקטע האחרון יהיה קצר יותר.</p>
                )}
                <button
                  type="button"
                  className="text"
                  onClick={() => {
                    setDraft(defaults);
                    newForm((x) => x + 1);
                  }}
                >
                  שחזור ברירות מחדל
                </button>
                {location.protocol !== "file:" && (
                  <p>
                    <a href="/Wingate.html" download>
                      <Download /> הורדת האפליקציה לשימוש מקומי
                    </a>
                    <br />
                    <a href="/calibration.mp4" download>
                      <Download /> סרטון כיול סינתטי · 10 סיבובים
                    </a>
                    <br />
                    <a href="/source.zip" download>
                      <Download /> קוד המקור והוראות הפעלה
                    </a>
                  </p>
                )}
              </>
            )}
            {modal.includes("הוספה") &&
              people.some((p) => p.name === person.name.trim()) && (
                <p className="error">השם או הקוד כבר קיימים במאגר.</p>
              )}
            <hr />
            <div className="actions">
              <button
                className="primary"
                disabled={
                  modal.includes("נסיין") &&
                  (!person.name.trim() ||
                    (modal.includes("הוספה") &&
                      people.some((p) => p.name === person.name.trim())))
                }
              >
                שמירה
              </button>
              <button
                type="button"
                className="outline"
                onClick={() => setModal("")}
              >
                ביטול
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
createRoot(document.getElementById("root")!).render(<App />);
