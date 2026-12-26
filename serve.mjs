import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
const files = new Map([
  ["/", ["dist/index.html", "text/html; charset=utf-8"]],
  ["/Wingate.html", ["dist/index.html", "text/html; charset=utf-8"]],
  ["/calibration.mp4", ["assets/calibration.mp4", "video/mp4"]],
  ["/source.zip", ["dist/source.zip", "application/zip"]],
]);
createServer(async (req, res) => {
  const route = req.url.split("?")[0];
  const file = files.get(route);
  if (!file || !["GET", "HEAD"].includes(req.method)) {
    res.writeHead(404);
    res.end();
    return;
  }
  try {
    const data = await readFile(file[0]);
    res.setHeader("Content-Type", file[1]);
    res.setHeader("X-Content-Type-Options", "nosniff");
    res.setHeader("Cache-Control", "no-store");
    if (route !== "/")
      res.setHeader(
        "Content-Disposition",
        'attachment; filename="' + route.slice(1) + '"',
      );
    res.end(data);
  } catch {
    res.writeHead(404);
    res.end();
  }
}).listen(3000, "0.0.0.0");
