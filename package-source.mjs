import { readFileSync, readdirSync, writeFileSync } from "node:fs";
import { zipSync } from "fflate";
const files = {};
for (const dir of ["src", "assets", "tests"])
  for (const name of readdirSync(dir))
    files[dir + "/" + name] = readFileSync(dir + "/" + name);
for (const name of [
  "README.md",
  "package.json",
  "package-lock.json",
  "serve.mjs",
  "package-source.mjs",
  "index.html",
  "vite.config.js",
  "tsconfig.json",
  "NOTICES.txt",
])
  files[name] = readFileSync(name);
files["Wingate.html"] = readFileSync("dist/index.html");
writeFileSync("dist/source.zip", zipSync(files));
