// Editorial tools stay on the editing workstation and outside the static kiosk.
import http from "node:http";
import fs from "node:fs";
import sharp from "sharp";
import { load } from "cheerio";
const read = (name) => JSON.parse(fs.readFileSync(name + ".json"));
const write = (name, value) =>
  fs.writeFileSync(name + ".json", JSON.stringify(value, null, 2) + "\n");
const origin = "http://127.0.0.1:5189";
http
  .createServer(async (req, res) => {
    res.setHeader(
      "Content-Security-Policy",
      "default-src 'self'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; frame-ancestors 'none'",
    );
    if (req.headers.host !== "127.0.0.1:5189") return res.writeHead(403).end();
    if (req.method === "GET" && req.url === "/")
      return res
        .writeHead(200, { "Content-Type": "text/html; charset=utf-8" })
        .end(fs.readFileSync("editor.html"));
    const missions = read("missions"),
      stories = read("stories"),
      featured = read("featured"),
      photos = read("photos");
    if (req.method === "GET" && req.url === "/data")
      return res.writeHead(200, { "Content-Type": "application/json" }).end(
        JSON.stringify({
          missions,
          stories,
          featured,
          photos,
          source: missions.map((m) =>
            load(fs.readFileSync("pages/" + m.localFile))(
              ".mission-profile-text",
            )
              .text()
              .replace(/\s+/g, " ")
              .trim(),
          ),
        }),
      );
    if (
      req.method !== "POST" ||
      req.url !== "/save" ||
      req.headers.origin !== origin ||
      req.headers["content-type"] !== "application/json"
    )
      return res.writeHead(403).end();
    try {
      req.setEncoding("utf8");
      let body = "";
      for await (const chunk of req) {
        body += chunk;
        if (body.length > 40000000) throw Error("Choose a smaller image");
      }
      const {
        id,
        story,
        question,
        help,
        prayer,
        weekly,
        image,
        caption,
        portrait,
        remove,
      } = JSON.parse(body);
      const m = missions.find((p) => p.localFile === id + ".html");
      if (!m || !story.trim())
        throw Error("A partner and a story are required");
      const entry = stories[id];
      Object.assign(entry, {
        story,
        question: question || undefined,
        help: help || undefined,
        prayer: prayer || undefined,
      });
      if (weekly) featured.name = m.name;
      else if (featured.name === m.name) featured.name = "";
      let album = photos.collections.find((c) => c.mission === m.name);
      if (album)
        album.photos = album.photos.filter((p) => !remove.includes(p.file));
      if (image) {
        const bytes = Buffer.from(image.split(",")[1], "base64");
        const optimized = await sharp(bytes)
          .rotate()
          .resize({
            width: 3840,
            height: 2560,
            fit: "inside",
            withoutEnlargement: true,
          })
          .webp({ quality: 93 })
          .toBuffer();
        if (portrait) {
          fs.writeFileSync("public/images/" + id + ".webp", optimized);
          fs.mkdirSync("originals", { recursive: true });
          fs.writeFileSync("originals/" + id + ".webp", optimized);
        } else {
          const file = id + "-" + Date.now() + ".webp";
          fs.mkdirSync("public/photos", { recursive: true });
          fs.writeFileSync("public/photos/" + file, optimized);
          if (!album) {
            album = { mission: m.name, title: m.name, photos: [] };
            photos.collections.push(album);
          }
          album.photos.push({ file, caption });
        }
      }
      write("stories", stories);
      write("photos", photos);
      write("featured", featured);
      res.end("Saved in V2. Rebuild before copying to the TV.");
    } catch (e) {
      res.writeHead(400).end(e.message);
    }
  })
  .listen(5189, "127.0.0.1", () => console.log("Local V2 editor", origin));
