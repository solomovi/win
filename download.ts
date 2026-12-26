import { strToU8, zipSync } from "fflate";
import { metrics, stats, group, modes, type Test } from "./model";
type Row = (string | number | null)[];
function sheets(list: Test[]) {
  const m = metrics(list[0]);
  const summary: Row[] = [
    [
      "נסיין",
      "מבחן",
      "תאריך",
      "שיטה",
      "גיל",
      "מין",
      "משקל בק״ג",
      "גובה בס״מ",
      "פעילות",
      "עומס kgf",
      "מרחק לסיבוב במטרים",
      "דגם",
      "הערות",
      "משך בשניות",
      "אורך מקטע",
      "תחילת הסרטון בשניות",
      "מספר פריימים",
      ...m.map(([l, _, u]) => l + " " + u),
    ],
  ];
  const intervals: Row[] = [
    [
      "נסיין",
      "מבחן",
      "תאריך",
      "מקטע",
      "התחלה בשניות",
      "סיום בשניות",
      "סיבובים",
      "RPM",
      "הספק W",
      "ירידה מהשיא %",
    ],
  ];
  const events: Row[] = [
    [
      "נסיין",
      "מבחן",
      "תאריך",
      "סוג",
      "מספר",
      "שניות מתחילת המבחן",
      "שניות בסרטון",
    ],
  ];
  for (const t of list) {
    const id = [t.name, +t.number, t.date],
      s = stats(t);
    summary.push([
      ...id,
      modes[t.mode],
      Number(t.age) || null,
      t.gender,
      Number(t.mass) || null,
      Number(t.height) || null,
      t.level,
      Number(t.load) || null,
      Number(t.distance) || null,
      t.device,
      t.notes,
      t.duration,
      t.step,
      t.start,
      t.frames,
      ...metrics(t).map((x) => x[1]),
    ]);
    s.rows.forEach((r, i) =>
      intervals.push([
        ...id,
        i + 1,
        r.from,
        r.to,
        r.count,
        r.rpm,
        r.power,
        s.peak ? ((s.peak - r.rpm) * 100) / s.peak : null,
      ]),
    );
    [t.events, t.raw, t.issues].forEach((a, k) =>
      a.forEach((v, i) =>
        events.push([
          ...id,
          ["סיבוב לחישוב", "סיבוב מקורי", "אובדן מעקב"][k],
          i + 1,
          v,
          t.mode === 2 ? t.start + v : null,
        ]),
      ),
    );
  }
  const out: Record<string, Row[]> = {
    סיכום: summary,
    מקטעים: intervals,
    זמנים: events,
  };
  if (list.length > 1)
    out["סטטיסטיקה"] = [
      ["מדד", "יחידה", "מספר מדידות", "ממוצע", "סטיית תקן מדגמית"],
      ...group(list).map((r) => [...r]),
    ];
  return out;
}
const esc = (s: string) =>
  s
    .replace(/[\x00-\x08\x0b\x0c\x0e-\x1f]/g, "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;");
function excel(data: ReturnType<typeof sheets>) {
  const paths: Record<string, Uint8Array> = {};
  const add = (name: string, xml: string) =>
    (paths[name] = strToU8('<?xml version="1.0" encoding="UTF-8"?>' + xml));
  const rel =
    "http://schemas.openxmlformats.org/officeDocument/2006/relationships";
  const rels = (content: string) =>
    '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' +
    content +
    "</Relationships>";
  const mime = "application/vnd.openxmlformats-officedocument.spreadsheetml.";
  const ns = "http://schemas.openxmlformats.org/spreadsheetml/2006/main";
  add(
    "_rels/.rels",
    rels(
      '<Relationship Id="rId1" Type="' +
        rel +
        '/officeDocument" Target="xl/workbook.xml"/>',
    ),
  );
  let manifest = "",
    refs = "",
    names = "";
  Object.entries(data).forEach(([name, rows], i) => {
    const id = i + 1,
      path = "worksheets/sheet" + id + ".xml";
    manifest +=
      '<Override PartName="/xl/' +
      path +
      '" ContentType="' +
      mime +
      'worksheet+xml"/>';
    refs +=
      '<Relationship Id="rId' +
      id +
      '" Type="' +
      rel +
      '/worksheet" Target="' +
      path +
      '"/>';
    names +=
      '<sheet name="' + name + '" sheetId="' + id + '" r:id="rId' + id + '"/>';
    const bars =
      i === 1
        ? ["G", "H", "I", "J"]
            .map(
              (col, n) =>
                '<conditionalFormatting sqref="' +
                col +
                "2:" +
                col +
                rows.length +
                '"><cfRule type="dataBar" priority="' +
                (n + 1) +
                '"><dataBar><cfvo type="num" val="0"/><cfvo type="max"/><color rgb="FF45D6C1"/></dataBar></cfRule></conditionalFormatting>',
            )
            .join("")
        : "";
    add(
      "xl/" + path,
      '<worksheet xmlns="' +
        ns +
        '"><sheetViews><sheetView workbookViewId="0" rightToLeft="1"><pane ySplit="1" topLeftCell="A2" state="frozen"/></sheetView></sheetViews><cols><col min="1" max="35" width="24" customWidth="1"/></cols><sheetData>' +
        rows
          .map(
            (row) =>
              "<row>" +
              row
                .map((v) =>
                  typeof v === "number"
                    ? "<c><v>" + v + "</v></c>"
                    : '<c t="inlineStr"><is><t>' +
                      esc(v ?? "") +
                      "</t></is></c>",
                )
                .join("") +
              "</row>",
          )
          .join("") +
        "</sheetData>" +
        bars +
        "</worksheet>",
    );
  });
  add(
    "xl/workbook.xml",
    '<workbook xmlns="' +
      ns +
      '" xmlns:r="' +
      rel +
      '"><sheets>' +
      names +
      "</sheets></workbook>",
  );
  add("xl/_rels/workbook.xml.rels", rels(refs));
  add(
    "[Content_Types].xml",
    '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="' +
      mime +
      'sheet.main+xml"/>' +
      manifest +
      "</Types>",
  );
  return zipSync(paths);
}
export function download(list: Test[], xlsx: boolean) {
  const data = sheets(list);
  const csv = () =>
    "\ufeff" +
    Object.entries(data)
      .flatMap(([name, rows]) =>
        rows.map((row) =>
          [name, ...row]
            .map(
              (v) =>
                '"' +
                (typeof v === "string" && /^[\s]*[=+@-]/.test(v) ? "'" : "") +
                String(v ?? "").replaceAll('"', '""') +
                '"',
            )
            .join(","),
        ),
      )
      .join("\r\n");
  const url = URL.createObjectURL(
    new Blob([xlsx ? excel(data) : csv()], {
      type: xlsx
        ? "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
        : "text/csv;charset=utf-8",
    }),
  );
  const a = document.createElement("a");
  a.href = url;
  a.download = "Wingate." + (xlsx ? "xlsx" : "csv");
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 5000);
}
