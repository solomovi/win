import { useEffect, useRef, useState, type MouseEvent } from "react";
import {
  Input,
  BlobSource,
  MP4,
  QTFF,
  VideoSampleSink,
  EncodedPacketSink,
  type VideoSample,
} from "mediabunny";
import {
  Play,
  Square,
  Undo2,
  Upload,
  Camera,
  RotateCcw,
  Save,
  StepBack,
  StepForward,
  Pause,
  Plus,
  Trash2,
} from "lucide-react";
import { Tracker, pick, type Pt, type Calibration } from "./tracking";
import { fmt, modes, type Config, type Test, type Entry } from "./model";

type Clip = {
  input: Input;
  sink: VideoSampleSink;
  stamps: number[];
  offset: number;
  length: number;
};
const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
export function EditEvents({
  events,
  set,
  duration,
  cursor,
}: {
  events: number[];
  set: (a: number[]) => void;
  duration: number;
  cursor?: number;
}) {
  const [val, edit] = useState("");
  const add = (n: number) => {
    if (n > 0 && n <= duration && !events.includes(n)) {
      set([...events, n].sort((a, b) => a - b));
      edit("");
    }
  };
  return (
    <details className="correction">
      <summary>אימות ותיקון סיבובים ({events.length})</summary>
      <p>הזמנים בשניות מתחילת המבחן. לחיצה על זמן תסיר את הסיבוב.</p>
      <div className="actions wrap">
        <input
          type="number"
          step="any"
          placeholder="זמן בשניות"
          value={val}
          onChange={(e) => edit(e.target.value)}
        />
        <button
          className="outline"
          disabled={!(+val > 0 && +val <= duration) || events.includes(+val)}
          onClick={() => add(+val)}
        >
          <Plus />
          הוספה
        </button>
        {cursor != null && (
          <button
            className="outline"
            disabled={
              cursor <= 0 || cursor > duration || events.includes(cursor)
            }
            onClick={() => add(cursor)}
          >
            הוספה בפריים הנוכחי ({fmt(cursor, 3)})
          </button>
        )}
      </div>
      <div className="actions wrap stamps" dir="ltr">
        {events.map((t, i) => (
          <button key={i} onClick={() => set(events.filter((_, j) => j !== i))}>
            {t.toFixed(3)}
            <Trash2 />
          </button>
        ))}
      </div>
    </details>
  );
}
export default function Measure({
  entry,
  config,
  save,
}: {
  entry: Entry;
  config: Config;
  save: (t: Test) => void;
}) {
  const manual = entry.mode === 0,
    file = entry.mode === 2,
    cam = entry.mode === 1;
  const canvas = useRef<HTMLCanvasElement>(null),
    video = useRef<HTMLVideoElement>(null);
  const [buffer] = useState(() => document.createElement("canvas"));
  const source = useRef(buffer),
    tracker = useRef<Tracker | null>(null);
  const stream = useRef<MediaStream | null>(null),
    audio = useRef<AudioContext | null>(null),
    clip = useRef<Clip | null>(null);
  const [phase, setPhase] = useState("idle"),
    [error, err] = useState(""),
    [ready, setReady] = useState(false);
  const [events, set] = useState<number[]>([]),
    raw = useRef<number[]>([]),
    [elapsed, time] = useState(0),
    [lost, signal] = useState(false);
  const [center, C] = useState<Pt>(),
    [cal, K] = useState<Calibration>(),
    [check, checkMsg] = useState(""),
    [fps, rate] = useState(0);
  const [from, F] = useState(0),
    [to, T] = useState(config.duration),
    [cursor, seek] = useState(0),
    [speed, S] = useState(0.5);
  const [playing, P] = useState(false),
    token = useRef(0),
    cameraActive = useRef(false),
    start = useRef(0),
    lastMedia = useRef(0);
  const running = phase === "run",
    done = phase === "done",
    trial = phase === "check",
    busy = trial || running || phase === "load";
  const duration = file ? +(to - from).toFixed(6) : config.duration;
  const locks = busy || playing;
  const fresh = useRef({ phase, cal, center });
  fresh.current = { phase, cal, center };
  useEffect(
    () => () => {
      token.current++;
      cameraActive.current = false;
      stream.current?.getTracks().forEach((t) => t.stop());
      clip.current?.input.dispose();
      audio.current?.close();
    },
    [],
  );
  function tone(f: number) {
    const a = audio.current;
    if (!a || !config.sound || file) return;
    const o = a.createOscillator(),
      g = a.createGain();
    o.frequency.value = f;
    g.gain.value = 0.15;
    g.gain.exponentialRampToValueAtTime(0.001, a.currentTime + 0.32);
    o.connect(g);
    g.connect(a.destination);
    o.start();
    o.stop(a.currentTime + 0.33);
  }
  function finish() {
    if (
      cam &&
      tracker.current &&
      duration - (tracker.current.last?.t ?? 0) > 0.16 &&
      !tracker.current.lost
    )
      tracker.current.issues.push(tracker.current.last?.t ?? 0);
    const list = tracker.current?.events ?? raw.current;
    raw.current = list.slice();
    set(list.slice());
    time(duration);
    setPhase("done");
    tone(1200);
  }
  useEffect(() => {
    if (!running || file) return;
    let id = 0,
      segment = -1;
    function tick() {
      const t = (performance.now() - start.current) / 1000;
      if (t >= duration) {
        finish();
        return;
      }
      if (t >= 0 && Math.floor(t / config.step) > segment) {
        segment = Math.floor(t / config.step);
        tone(segment ? 680 : 930);
      }
      time(t);
      id = requestAnimationFrame(tick);
    }
    tick();
    function space(e: KeyboardEvent) {
      if (e.code === "Space") {
        e.preventDefault();
        if (!e.repeat && manual) tap();
      }
    }
    window.addEventListener("keydown", space);
    return () => {
      cancelAnimationFrame(id);
      window.removeEventListener("keydown", space);
    };
  }, [running]);
  function tap() {
    const t = (performance.now() - start.current) / 1000;
    if (t > 0 && t <= duration) {
      raw.current.push(t);
      set(raw.current.slice());
    }
  }
  function draw(sample: VideoSample | HTMLVideoElement) {
    const src = source.current,
      w = "videoWidth" in sample ? sample.videoWidth : sample.displayWidth,
      h = "videoHeight" in sample ? sample.videoHeight : sample.displayHeight;
    const k = Math.min(1, 720 / Math.max(w, h));
    if (src.width !== Math.round(w * k) || src.height !== Math.round(h * k)) {
      src.width = Math.round(w * k);
      src.height = Math.round(h * k);
    }
    const ctx = src.getContext("2d", { willReadFrequently: true })!;
    if ("videoWidth" in sample)
      ctx.drawImage(sample, 0, 0, src.width, src.height);
    else sample.draw(ctx, 0, 0, src.width, src.height);
  }
  function paint(
    c = fresh.current.center,
    k = fresh.current.cal,
    tr = tracker.current,
  ) {
    const out = canvas.current,
      src = source.current;
    if (!out) return;
    out.width = src.width;
    out.height = src.height;
    const g = out.getContext("2d")!;
    g.drawImage(src, 0, 0);
    g.strokeStyle = "#13ffe2";
    g.lineWidth = 2;
    g.fillStyle = "white";
    if (!c) return;
    g.beginPath();
    g.arc(c.x, c.y, 5, 0, Math.PI * 2);
    g.fill();
    g.stroke();
    if (!k) return;
    g.setLineDash([6, 4]);
    g.beginPath();
    g.arc(
      c.x,
      c.y,
      Math.hypot(c.x - k.marker.x, c.y - k.marker.y),
      0,
      Math.PI * 2,
    );
    g.stroke();
    g.setLineDash([]);
    const path = tr?.trail ?? [k.marker];
    g.beginPath();
    for (const p of path) g.lineTo(p.x, p.y);
    g.stroke();
    const p = path.at(-1);
    if (p) {
      g.beginPath();
      g.arc(p.x, p.y, 10, 0, Math.PI * 2);
      g.stroke();
    }
  }
  function pixels() {
    const src = source.current;
    return src.getContext("2d")!.getImageData(0, 0, src.width, src.height);
  }
  function calibrate(e: MouseEvent<HTMLCanvasElement>) {
    if (locks || done || !ready || cal) return;
    const out = e.currentTarget,
      rect = out.getBoundingClientRect();
    const p = {
      x: ((e.clientX - rect.left) * out.width) / rect.width,
      y: ((e.clientY - rect.top) * out.height) / rect.height,
    };
    err("");
    if (!center) {
      C(p);
      paint(p);
      return;
    }
    const h = pick(pixels(), p);
    if (h < 0 || Math.hypot(center.x - p.x, center.y - p.y) < 12) {
      err("בחרו סמן בצבע רווי, רחוק יותר ממרכז הציר.");
      return;
    }
    const k = { center, marker: p, hue: h };
    K(k);
    paint(center, k);
  }
  function resetCalibration() {
    C(undefined);
    K(undefined);
    checkMsg("");
    err("");
    tracker.current = null;
    signal(false);
    const out = canvas.current;
    if (out) out.getContext("2d")!.drawImage(source.current, 0, 0);
  }
  async function camera() {
    if (!navigator.mediaDevices?.getUserMedia) {
      err("מצלמה זמינה בדפדפן תומך דרך HTTPS או localhost.");
      return;
    }
    err("");
    setPhase("load");
    try {
      const s = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: { ideal: "environment" },
          frameRate: { ideal: 60 },
          width: { ideal: 1280 },
        },
        audio: false,
      });
      const v = video.current;
      if (!v) {
        s.getTracks().forEach((t) => t.stop());
        return;
      }
      stream.current = s;
      v.srcObject = s;
      await v.play();
      rate(s.getVideoTracks()[0].getSettings().frameRate ?? 0);
      setReady(true);
      setPhase("idle");
      cameraActive.current = true;
      function frame(clock: number, meta?: VideoFrameCallbackMetadata) {
        if (!cameraActive.current || !v || stream.current !== s) return;
        const ts = meta?.mediaTime ?? v.currentTime;
        const state = fresh.current.phase;
        if (ts !== lastMedia.current && state !== "done") {
          lastMedia.current = ts;
          draw(v);
          const t =
              ((meta?.captureTime ?? meta?.presentationTime ?? clock) -
                start.current) /
              1000,
            tr = tracker.current;
          if (
            tr &&
            (state === "check" || state === "run") &&
            t >= 0 &&
            (state === "check" || t <= duration)
          ) {
            tr.process(pixels(), t);
            signal(tr.lost);
            set(tr.events.slice());
          }
          paint();
        }
        if (v.requestVideoFrameCallback) v.requestVideoFrameCallback(frame);
        else requestAnimationFrame(frame);
      }
      frame(performance.now());
      s.getVideoTracks()[0].onended = () => {
        err("המצלמה נותקה. יש לבדוק את הספירה ולהפעיל מחדש.");
        setReady(false);
        cameraActive.current = false;
        setPhase("idle");
      };
    } catch {
      err("לא ניתן להפעיל מצלמה. בדקו הרשאות מצלמה ונסו שוב.");
      setPhase("idle");
    }
  }
  async function load(f: File) {
    const job = ++token.current;
    setReady(false);
    setPhase("load");
    resetCalibration();
    clip.current?.input.dispose();
    clip.current = null;
    const input = new Input({
      source: new BlobSource(f),
      formats: [MP4, QTFF],
    });
    try {
      const track = await input.getPrimaryVideoTrack();
      if (!track || !(await track.canDecode())) throw Error();
      const offset = await track.getFirstTimestamp(),
        length = +((await track.computeDuration()) - offset).toFixed(6),
        stamps: number[] = [];
      for await (const packet of new EncodedPacketSink(track).packets(
        undefined,
        undefined,
        { metadataOnly: true },
      )) {
        if (job !== token.current) {
          input.dispose();
          return;
        }
        stamps.push(packet.timestamp - offset);
      }
      stamps.sort((a, b) => a - b);
      if (!stamps.length || length <= 0) throw Error();
      clip.current = {
        input,
        sink: new VideoSampleSink(track),
        offset,
        length,
        stamps,
      };
      rate(stamps.length / length);
      F(0);
      T(Math.min(length, config.duration));
      setReady(true);
      setPhase("idle");
      await jump(0);
    } catch {
      input.dispose();
      err(
        "לא ניתן לפענח את הסרטון. נסו קובץ MP4 בקידוד H.264 בדפדפן עדכני שתומך ב־WebCodecs.",
      );
      setPhase("idle");
    }
  }
  async function jump(t: number) {
    const cl = clip.current;
    if (!cl) return;
    const job = ++token.current;
    P(false);
    t = Math.max(0, Math.min(t, cl.stamps.at(-1)!));
    seek(t);
    try {
      const s = await cl.sink.getSample(cl.offset + t + 0.000001);
      if (s) {
        if (job === token.current) {
          draw(s);
          paint(center, cal, null);
          seek(s.timestamp - cl.offset);
        }
        s.close();
      }
    } catch {
      if (job === token.current)
        err("קריאת הפריים נכשלה. נסו לטעון מחדש את הסרטון.");
    }
  }
  function step(dir: number) {
    const a = clip.current!.stamps;
    const i = a.findIndex((t) => t > cursor + 0.000001);
    jump(
      a[Math.max(0, Math.min(a.length - 1, (i < 0 ? a.length : i) - 1 + dir))],
    );
  }
  async function play(analyze: boolean, test = false) {
    const cl = clip.current!,
      job = ++token.current;
    const begin = analyze ? from : cursor >= cl.stamps.at(-1)! ? 0 : cursor,
      end = analyze ? to : cl.length;
    const tr = tracker.current,
      clock = performance.now();
    P(!analyze);
    err("");
    try {
      let prev = 0;
      for await (const frame of cl.sink.samples(
        cl.offset + begin,
        cl.offset + end + 0.000001,
      )) {
        try {
          if (job !== token.current) return;
          const sec = frame.timestamp - cl.offset,
            rel = sec - begin;
          if (rel < -0.000001 || sec > end + 0.000001) continue;
          if (!analyze) {
            const wait = (rel * 1000) / speed - (performance.now() - clock);
            if (wait > 0) await sleep(wait);
            if (job !== token.current) return;
          }
          draw(frame);
          if (analyze && tr) {
            tr.process(pixels(), Math.max(0, rel));
          }
          if (!analyze || performance.now() - prev > 35) {
            prev = performance.now();
            paint(center, cal, analyze ? tr : null);
            seek(sec);
            if (analyze && tr) {
              time(rel);
              set(tr.events.slice());
              signal(tr.lost);
            }
            await sleep(0);
          }
        } finally {
          frame.close();
        }
      }
      if (job !== token.current) return;
      if (analyze && tr) {
        paint();
        if (test) endCheck();
        else finish();
      }
    } catch {
      err("ניתוח הסרטון הופסק עקב שגיאת פענוח.");
      setPhase("idle");
    } finally {
      if (job === token.current) P(false);
    }
  }
  function begin(test = false) {
    if (config.sound && window.AudioContext && !file) {
      audio.current ??= new AudioContext();
      audio.current.resume();
    }
    tracker.current = cal ? new Tracker(cal) : null;
    raw.current = [];
    set([]);
    err("");
    signal(false);
    const delay = file || test ? 0 : config.delay;
    start.current = performance.now() + delay * 1000;
    if (manual)
      requestAnimationFrame(() =>
        document.querySelector(".monitor")?.scrollIntoView({ block: "center" }),
      );
    time(-delay);
    setPhase(test ? "check" : "run");
    if (file) play(true, test);
  }
  function endCheck() {
    const tr = tracker.current!;
    checkMsg(
      "בבדיקה זוהו " +
        tr.events.length +
        " סיבובים. מספר צפוי בבדיקת כיול – 10" +
        (tr.issues.length ? " · נרשמו הפרעות במעקב" : ""),
    );
    cancel();
  }
  function cancel() {
    token.current++;
    setPhase("idle");
    time(0);
    set([]);
    tracker.current = null;
    P(false);
    signal(false);
  }
  const current = Math.max(
    0,
    Math.min(
      Math.ceil(duration / config.step) - 1,
      Math.floor(Math.max(0, elapsed) / config.step),
    ),
  );
  const last = events.at(-1) ?? 0;
  const rpm =
    events.length && elapsed - last < 2
      ? 60 / (last - (events.at(-2) ?? 0))
      : 0;
  const gaps = tracker.current?.issues ?? [];
  return (
    <div className="panel padded measurement">
      <div className="row wrap">
        <h2>
          {entry.name} · {modes[entry.mode]}
        </h2>
        <span>
          {fmt(duration, 3)} שניות · מקטעים של {config.step} שניות
        </span>
      </div>
      <hr />
      {!manual && (
        <>
          <video muted playsInline ref={video} hidden />
          {!ready && (
            <div className="upload">
              <Camera size={45} />
              <h3>{cam ? "הפעלת מצלמה" : "בחירת סרטון לניתוח"}</h3>
              <p>
                צילום מהצד, מול ציר הדוושות. ודאו שהסמן הצבעוני גלוי לאורך כל
                הסיבוב.
              </p>
              {phase === "load" ? (
                <b>טוען…</b>
              ) : cam ? (
                <button className="primary" onClick={camera}>
                  הפעלת מצלמה
                </button>
              ) : (
                <label className="primary">
                  <Upload />
                  בחירת קובץ MP4 או MOV
                  <input
                    type="file"
                    hidden
                    accept=".mov,.mp4,video/mp4,video/quicktime"
                    onChange={(e) =>
                      e.target.files?.[0] && load(e.target.files[0])
                    }
                  />
                </label>
              )}
            </div>
          )}
          {cam && running && (
            <div className="liveLine">
              <strong>
                {elapsed < 0
                  ? "התכוננו · " + Math.ceil(-elapsed)
                  : fmt(duration - elapsed) + " שניות לסיום"}
              </strong>
              <span>{events.length} סיבובים</span>
              <bdi>{fmt(rpm)} RPM</bdi>
              {lost && <b>אבד המעקב</b>}
            </div>
          )}
          {ready && (
            <div className="guide">
              <b>
                {!center
                  ? "1. לחצו בתמונה על מרכז ציר הדוושות"
                  : !cal
                    ? "2. לחצו על המדבקה הצבעונית שעל זרוע הדוושה"
                    : trial
                      ? "בדיקת כיול · יש להשלים 10 סיבובים מלאים"
                      : done
                        ? "המדידה הסתיימה"
                        : running
                          ? "המדידה פעילה"
                          : "הכיול הושלם"}
              </b>{" "}
              · <bdi>{fmt(fps)} FPS</bdi>
            </div>
          )}
          <canvas
            className="feed"
            ref={canvas}
            hidden={!ready}
            onClick={calibrate}
          />
          {ready && file && (
            <>
              <div dir="ltr" className="videoControls">
                <button
                  disabled={busy}
                  title="פריים קודם"
                  onClick={() => step(-1)}
                >
                  <StepBack />
                </button>
                <button
                  disabled={busy}
                  title="ניגון והשהיה"
                  onClick={() =>
                    playing ? (token.current++, P(false)) : play(false)
                  }
                >
                  {playing ? <Pause /> : <Play />}
                </button>
                <button
                  disabled={busy}
                  title="פריים הבא"
                  onClick={() => step(1)}
                >
                  <StepForward />
                </button>
                <input
                  type="range"
                  disabled={busy}
                  min="0"
                  max={clip.current!.length}
                  step=".001"
                  value={cursor}
                  onChange={(e) => jump(+e.target.value)}
                />
                <bdi>{cursor.toFixed(3)}s</bdi>
                <select
                  value={speed}
                  disabled={locks}
                  onChange={(e) => S(+e.target.value)}
                >
                  {[0.1, 0.25, 0.5, 1].map((n) => (
                    <option value={n} key={n}>
                      {n}×
                    </option>
                  ))}
                </select>
              </div>
              {!done && (
                <div className="actions wrap rangeFields">
                  <label>
                    התחלה בשניות
                    <input
                      type="number"
                      disabled={locks}
                      value={from}
                      min="0"
                      step=".001"
                      onChange={(e) => F(+e.target.value)}
                    />
                  </label>
                  <button
                    className="text"
                    disabled={locks}
                    onClick={() => {
                      F(cursor);
                      T(
                        Math.min(
                          clip.current!.length,
                          cursor + config.duration,
                        ),
                      );
                    }}
                  >
                    התחלה מכאן
                  </button>
                  <label>
                    סיום בשניות
                    <input
                      type="number"
                      disabled={locks}
                      value={to}
                      step=".001"
                      max={clip.current!.length}
                      onChange={(e) => T(+e.target.value)}
                    />
                  </label>
                  <button
                    className="text"
                    disabled={locks}
                    onClick={() => T(cursor)}
                  >
                    סיום כאן
                  </button>
                  <button
                    className="text"
                    disabled={locks}
                    onClick={() => {
                      clip.current?.input.dispose();
                      clip.current = null;
                      setReady(false);
                    }}
                  >
                    החלפת סרטון
                  </button>
                </div>
              )}
              {duration > 3600 && (
                <p className="error">בחרו טווח של עד שעה לניתוח.</p>
              )}
              {duration !== config.duration && (
                <p className="warning">
                  משך הסרטון הנבחר שונה ממשך המבחן שהוגדר ({config.duration}{" "}
                  שניות).
                </p>
              )}
            </>
          )}
          {ready && !locks && !done && cal && (
            <p className="calNote">
              לבדיקת הכיול{" "}
              {cam
                ? "התחילו את הבדיקה, בצעו 10 סיבובים ועצרו אותה."
                : "בחרו טווח שמכיל בדיוק 10 סיבובים והשוו לספירה ידנית."}{" "}
              מומלץ להשתמש בסמן בולט בצבע ייחודי ובצילום יציב.
            </p>
          )}
          {ready && !locks && !done && (
            <div className="actions wrap">
              <button className="outline" onClick={resetCalibration}>
                <RotateCcw />
                כיול מחדש
              </button>
              {cal && (
                <button className="outline" onClick={() => begin(true)}>
                  בדיקת 10 סיבובים
                </button>
              )}
            </div>
          )}
          {check && <p>{check}</p>}
          {lost && (
            <p className="error">אבד המעקב אחר הסמן. בדקו תאורה והסתרות.</p>
          )}
        </>
      )}
      {error && <p className="error">{error}</p>}
      {(manual || ready) && (
        <>
          <div className="monitor">
            <div className="timer" dir="ltr">
              {elapsed < 0
                ? Math.ceil(-elapsed)
                : Math.max(0, duration - elapsed).toFixed(2)}
            </div>
            <span>
              {elapsed < 0
                ? "התכוננו"
                : done
                  ? "המבחן הסתיים"
                  : trial
                    ? "בדיקת כיול"
                    : "שניות לסיום"}
            </span>
            <progress max={duration || 1} value={Math.max(0, elapsed)} />
            <div className="readouts">
              {[
                ["סיבובים", events.length],
                [
                  "מקטע",
                  current + 1 + " / " + Math.ceil(duration / config.step),
                ],
                [
                  "במקטע הנוכחי",
                  events.filter(
                    (t) =>
                      t > current * config.step &&
                      t <= (current + 1) * config.step,
                  ).length,
                ],
                ["סל״ד", fmt(done ? (events.length * 60) / duration : rpm)],
              ].map(([k, v]) => (
                <div key={k}>
                  <b dir="ltr">{v}</b>
                  {k}
                </div>
              ))}
            </div>
          </div>
          {manual && running && (
            <>
              <button className="tap" disabled={elapsed < 0} onClick={tap}>
                +1 סיבוב · מקש רווח
              </button>
              <button
                disabled={!events.length}
                className="text"
                onClick={() => {
                  raw.current.pop();
                  set(raw.current.slice());
                }}
              >
                <Undo2 />
                ביטול סיבוב אחרון
              </button>
            </>
          )}
          {!!gaps.length && (
            <p className="warning">
              נרשמו {gaps.length} הפרעות במעקב. בדקו את הספירה סביב השניות{" "}
              {gaps
                .slice(0, 10)
                .map((n) => fmt(n, 2))
                .join(", ")}
              .
            </p>
          )}
          {done && events.length === 0 && (
            <p className="warning">
              לא נרשמו סיבובים מלאים. בדקו את המדידה לפני השמירה.
            </p>
          )}
          {done && (
            <EditEvents
              events={events}
              set={set}
              duration={duration}
              cursor={file ? cursor - from : undefined}
            />
          )}
          <div className="actions wrap center">
            {!busy && !done && (
              <button
                className="primary large"
                disabled={
                  playing ||
                  (!manual && !cal) ||
                  from < 0 ||
                  duration <= 0 ||
                  to > (clip.current?.length ?? Infinity) ||
                  duration > 3600
                }
                onClick={() => begin()}
              >
                <Play />
                {file ? "ניתוח הסרטון" : "התחלת מבחן"}
              </button>
            )}
            {trial && cam && (
              <button className="primary" onClick={endCheck}>
                סיום בדיקת הכיול
              </button>
            )}
            {(busy || done) && (
              <button className="outline" onClick={cancel}>
                <Square />
                {done ? "מדידה חוזרת" : "ביטול המדידה"}
              </button>
            )}
            {done && (
              <button
                className="primary"
                disabled={playing}
                onClick={() =>
                  save({
                    ...entry,
                    ...config,
                    duration,
                    id: crypto.randomUUID(),
                    events,
                    raw: raw.current,
                    issues: gaps,
                    frames: tracker.current?.frames ?? 0,
                    start: from,
                  })
                }
              >
                <Save />
                שמירה והצגת תוצאות
              </button>
            )}
          </div>
        </>
      )}
    </div>
  );
}
