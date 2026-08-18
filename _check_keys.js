import fs from "fs";
import path from "path";

function getKeys(obj, prefix = "") {
  let keys = [];
  for (const [k, v] of Object.entries(obj)) {
    const full = prefix ? prefix + "." + k : k;
    if (typeof v === "object" && v !== null) keys.push(...getKeys(v, full));
    else keys.push(full);
  }
  return keys;
}

const de = JSON.parse(fs.readFileSync("messages/de.json", "utf8"));
const deKeys = new Set(getKeys(de));

function walk(dir) {
  const files = [];
  for (const f of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, f.name);
    if (f.isDirectory()) files.push(...walk(full));
    else if (f.name.endsWith(".tsx") || f.name.endsWith(".ts"))
      files.push(full);
  }
  return files;
}

const usedKeys = new Set();
const files = walk("app");
for (const file of files) {
  const content = fs.readFileSync(file, "utf8");
  const re = /\bt\("([^"]+)"\)/g;
  let m;
  while ((m = re.exec(content)) !== null) {
    usedKeys.add(m[1]);
  }
}

const missing = [...usedKeys].filter((k) => !deKeys.has(k)).sort();
console.log("Used keys:", usedKeys.size);
console.log("Defined keys:", deKeys.size);
console.log("Missing keys:", missing.length);
if (missing.length > 0) missing.forEach((k) => console.log("  -", k));
