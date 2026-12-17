import fs from "node:fs";
const read = (name) => JSON.parse(fs.readFileSync(name + ".json"));
const missions = read("missions"),
  stories = read("stories"),
  photos = read("photos");
const gallery = new Set(
  photos.collections.flatMap((c) => c.photos.map((p) => p.file)),
);
for (const m of missions) {
  const id = m.localFile.slice(0, -5);
  if (!stories[id]?.story || !fs.existsSync("dist/images/" + id + ".webp"))
    throw Error("Incomplete profile " + m.name);
}
for (const file of gallery)
  if (!fs.existsSync("dist/photos/" + file))
    throw Error("Missing photo " + file);
if (fs.existsSync("dist/photos"))
  for (const file of fs.readdirSync("dist/photos"))
    if (!gallery.has(file)) fs.unlinkSync("dist/photos/" + file);
console.log(
  missions.length,
  "profiles and",
  gallery.size,
  "trip photos checked",
);
