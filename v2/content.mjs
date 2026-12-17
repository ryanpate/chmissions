import fs from "node:fs";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { load } from "cheerio";
import sharp from "sharp";
const missions = JSON.parse(fs.readFileSync("missions.json"));
const download = async (url) =>
  (
    await promisify(execFile)(
      "curl",
      ["-fsSL", "--max-time", "25", "--retry", "1", url],
      { encoding: "buffer", maxBuffer: 16000000 },
    )
  ).stdout;
for (let i = 0; i < missions.length; i += 5)
  await Promise.all(
    missions.slice(i, i + 5).map(async (m) => {
      const id = m.localFile.replace(".html", ""),
        out = "public/images/" + id + ".webp";
      const original = ["webp", "jpg"]
        .map((ext) => "originals/" + id + "." + ext)
        .find((file) => fs.existsSync(file));
      const sync = process.argv.includes("--sync");
      if (!sync && fs.existsSync(out) && !original) return;
      try {
        const html = sync
          ? await download(m.url)
          : fs.readFileSync("pages/" + m.localFile);
        const $ = load(html);
        if (!$(".mission-profile-text").length) throw Error("Missing profile");
        const url = $('meta[property="og:image"]').attr("content") || m.image;
        if (new URL(url).hostname !== new URL(m.image).hostname)
          throw Error("Review new photo source");
        const source = original ?? (await download(url));
        const result = await sharp(source)
          .rotate()
          .resize({
            width: 2560,
            height: 2560,
            fit: "inside",
            withoutEnlargement: true,
          })
          .webp({ quality: 92 })
          .toBuffer({ resolveWithObject: true });
        fs.writeFileSync(out, result.data);
        if (sync) {
          const old = load(fs.readFileSync("pages/" + m.localFile));
          const text = (doc) =>
            doc(".mission-profile-text").text().replace(/\s+/g, " ").trim();
          if (text(old) !== text($))
            console.log("Review story changes for", m.name);
          $("script").remove();
          fs.writeFileSync(
            "pages/" + m.localFile,
            $.html($(".mission-profile-text")),
          );
        }
        console.log(id, result.info.width, result.info.height);
      } catch (e) {
        console.error(id, e.message);
        process.exitCode = 1;
      }
    }),
  );
