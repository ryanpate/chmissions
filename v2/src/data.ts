import raw from "../missions.json";
import stories from "../stories.json";
import photos from "../photos.json";
import featured from "../featured.json";
export type Story = {
  story: string;
  question?: string;
  help?: string;
  interests?: string[];
  prayer?: string;
};
type Collection = {
  mission: string;
  title: string;
  photos: { file: string; caption: string }[];
};
export const partners = raw.map(({ localFile, image, ...m }) => {
  const id = localFile.slice(0, -5);
  const info: Story = stories[id as keyof typeof stories];
  const gallery = (photos.collections as Collection[])
    .filter((c) => c.mission === m.name)
    .flatMap((c) =>
      c.photos.map((p) => ({
        src: "/photos/" + p.file,
        caption: p.caption || c.title,
      })),
    );
  return { ...m, id, ...info, src: "/images/" + id + ".webp", gallery };
});
export type Partner = (typeof partners)[number];
export type Destination = Partner | "springfield" | null;
export const weekly = partners.find((p) => p.name === featured.name);

export const inSpringfieldArea = (p: Partner) => p.type === "local";
export const springfield = partners.filter(inSpringfieldArea);

// One circuit includes every partner once. Spread the regional stops
// through the local stops, then space those Illinois visits across the world.
const local = springfield;
const regional = partners.filter((p) => p.type === "regional");
const globalStops = partners.filter((p) => p.type === "global");
function interleave(base: Partner[], insert: Partner[], offset = 0) {
  const result = [...base];
  insert.forEach((p, i) =>
    result.splice(
      Math.floor((i * base.length) / insert.length) + i + offset,
      0,
      p,
    ),
  );
  return result;
}
const illinois = interleave(local, regional, 1);

const itinerary = interleave(globalStops, illinois);
const first = itinerary.indexOf(weekly ?? local[0] ?? itinerary[0]);
export const slides = itinerary.slice(first).concat(itinerary.slice(0, first));
