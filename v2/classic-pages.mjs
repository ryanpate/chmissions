// The original kiosk only reads the profile section. Exclude third-party scripts.
import fs from "node:fs";
import { load } from "cheerio";

fs.mkdirSync("dist/classic/pages", { recursive: true });
for (const { localFile } of JSON.parse(
  fs.readFileSync("../data/missions.json"),
)) {
  const $ = load(fs.readFileSync("../pages/" + localFile));
  $("script").remove();
  fs.writeFileSync(
    "dist/classic/pages/" + localFile,
    $.html($(".mission-profile-text")),
  );
}
