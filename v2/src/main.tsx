import { useState, useEffect, useRef, type ReactNode } from "react";
import { createRoot } from "react-dom/client";
import { QRCodeSVG } from "qrcode.react";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";
import {
  ArrowRight,
  ArrowLeft,
  Earth,
  MapPin,
  HandHeart,
  UsersRound,
  ChevronLeft,
  ChevronRight,
  House,
  Pause,
  Play,
  Images,
  X,
  Hand,
} from "lucide-react";
import {
  partners,
  weekly,
  slides,
  inSpringfieldArea,
  type Partner,
  type Destination,
} from "./data";
import Globe from "./Globe";
import "./style.css";
gsap.registerPlugin(useGSAP);
const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
type View = "home" | "directory" | "serve" | "globe" | "group";
const scopes = ["All", "Local", "Regional", "Global"];
const topics = ["All", ...new Set(partners.flatMap((p) => p.interests || []))];
function Brand() {
  return (
    <div className="brand">
      <img src="/logo.svg" alt="" />
      Cherry Hills
      <span />
      Missions
    </div>
  );
}
function Animated({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  useGSAP(
    () => {
      if (reduce) return;
      gsap.from(".enter", {
        opacity: 0,
        y: 18,
        duration: 0.42,
        stagger: 0.055,
        ease: "power2.out",
        clearProps: "transform,opacity",
      });
    },
    { scope: ref },
  );
  return (
    <div ref={ref} className="scene">
      {children}
    </div>
  );
}
function Gallery({ p, close }: { p: Partner; close: () => void }) {
  const [i, set] = useState(0),
    x = useRef(0);
  const move = (d: number) =>
    set((i + d + p.gallery.length) % p.gallery.length);
  return (
    <div
      className="gallery"
      onPointerDown={(e) => (x.current = e.clientX)}
      onPointerUp={(e) => {
        const dx = e.clientX - x.current;
        if (Math.abs(dx) > innerWidth * 0.06) move(dx < 0 ? 1 : -1);
      }}
    >
      <img src={p.gallery[i].src} alt={p.gallery[i].caption} />
      <footer>
        {p.gallery.length > 1 && (
          <button onClick={() => move(-1)} aria-label="Previous photo">
            <ChevronLeft />
          </button>
        )}
        <span>
          {p.gallery[i].caption} · {i + 1} / {p.gallery.length}
        </span>
        {p.gallery.length > 1 && (
          <button onClick={() => move(1)} aria-label="Next photo">
            <ChevronRight />
          </button>
        )}
        <button onClick={close}>
          <X /> Close
        </button>
      </footer>
    </div>
  );
}
// Keep a running kiosk current without interrupting visitors or reloading offline.
if (import.meta.env.PROD && location.protocol === "https:") {
  let lastTouch = Date.now();
  for (const event of ["pointerdown", "keydown", "wheel"])
    window.addEventListener(event, () => {
      lastTouch = Date.now();
    });
  let checked = Date.now();
  setInterval(async () => {
    const now = Date.now();
    if (now - checked < 12 * 3600000 || now - lastTouch < 300000) return;
    try {
      const response = await fetch("/", { cache: "no-store" });
      if (!response.ok) return;
      const html = await response.text();
      if (html.includes(new URL(import.meta.url).pathname)) checked = now;
      else if (html.includes('id="root"') && lastTouch < now) location.reload();
    } catch {
      // Keep the current tour running and retry when connected.
    }
  }, 60000);
}

function App() {
  const [view, viewTo] = useState<View>("home"),
    [slide, setSlide] = useState(0),
    [paused, pause] = useState(reduce);
  const [filter, setFilter] = useState("All"),
    [page, setPage] = useState(0),
    [group, setGroup] = useState<Partner[]>([]);
  const [person, open] = useState<Partner | null>(null),
    [gallery, show] = useState(false);
  const [interlude, setInterlude] = useState(false);
  const [focus, setFocus] = useState<Destination>(null);
  const [globeAvailable, setGlobeAvailable] = useState(true);
  const go = (v: View, destination: Destination = null) => {
    setInterlude(false);
    setFocus(destination);
    viewTo(v);
    open(null);
    setFilter("All");
    setPage(0);
    show(false);
    pause(reduce);
    if (v === "home") setSlide(0);
  };
  const home = view === "home" && !person;
  const advance = (d: number) => {
    setInterlude(false);
    setSlide((i) => (i + d + slides.length) % slides.length);
  };
  useEffect(() => {
    if (!home || paused || interlude || slides.length < 2) return;
    const id = setTimeout(() => {
      if (globeAvailable && !reduce) setInterlude(true);
      else advance(1);
    }, 12000);
    return () => clearTimeout(id);
  }, [home, paused, slide, interlude, globeAvailable]);
  useEffect(() => {
    let id: number;
    const reset = () => {
      clearTimeout(id);
      if (!home || (paused && !reduce))
        id = window.setTimeout(() => go("home"), 90000);
    };
    const events = ["pointerdown", "pointermove", "keydown", "wheel"];
    events.forEach((e) => window.addEventListener(e, reset));
    reset();
    return () => {
      clearTimeout(id);
      events.forEach((e) => window.removeEventListener(e, reset));
    };
  }, [home, paused]);
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        if (gallery) show(false);
        else if (person) open(null);
        else go("home");
      }
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  });
  const serving = view === "serve";
  const list =
    view === "group"
      ? group
      : serving
        ? partners.filter(
            (p) =>
              p.help && (filter === "All" || p.interests?.includes(filter)),
          )
        : partners.filter(
            (p) => filter === "All" || p.type === filter.toLowerCase(),
          );
  const p = person || slides[slide];
  const nav = (
    <nav>
      {!home && (
        <button onClick={() => go("home")}>
          <House />
          Home
        </button>
      )}
      {view !== "directory" && (
        <button onClick={() => go("directory")}>
          <UsersRound />
          All partners
        </button>
      )}
      {view !== "serve" && (
        <button onClick={() => go("serve")}>
          <HandHeart />
          Serve locally
        </button>
      )}
      {!home && (view !== "globe" || person) && (
        <button onClick={() => go("globe", person)}>
          <Earth />
          Globe
        </button>
      )}
    </nav>
  );
  if (gallery) return <Gallery p={p} close={() => show(false)} />;
  const globeVisible = !person && (view === "globe" || interlude);
  const world = (home || globeVisible) && (
    <main
      className={"world" + (globeVisible ? "" : " dormant")}
      inert={!globeVisible}
    >
      <Globe
        mode={interlude ? "rotate" : globeVisible ? "explore" : "hidden"}
        focus={interlude ? slides[(slide + 1) % slides.length] : focus}
        departure={interlude ? slides[slide] : null}
        finishTour={() => advance(1)}
        takeControl={(partner) => go("globe", partner)}
        unavailable={() => {
          setGlobeAvailable(false);
          setInterlude(false);
        }}
        select={(items) => {
          if (items.length === 1) {
            if (interlude) go("globe");
            open(items[0]);
          } else {
            setGroup(items);
            go("group");
          }
        }}
        browse={() => go("directory")}
      />
      {interlude && (
        <button className="nextStory" onClick={() => advance(1)}>
          Next story <ArrowRight />
        </button>
      )}
      {globeVisible && nav}
    </main>
  );
  if (globeVisible) return <>{world}</>;
  if (home || person) {
    const nextList =
      view === "home" ? partners.filter((m) => m.type === p.type) : list;
    const next = () => {
      const index = (nextList.indexOf(p) + 1) % nextList.length;
      open(nextList[index]);
      if (view !== "home") setPage(Math.floor(index / 8));
    };
    return (
      <>
        {world}
        <main className="split" key={home ? "story" : "detail"}>
          <div className="portrait">
            <button
              key={p.id}
              className="picture"
              disabled={!home}
              aria-label={"Meet " + p.name}
              onClick={() => open(p)}
            >
              <span
                className="photoFill"
                aria-hidden="true"
                style={{ backgroundImage: "url(" + p.src + ")" }}
              />
              <img src={p.src} alt={p.name} draggable={false} />
            </button>
            {home && (
              <>
                <div className="photoControls">
                  <button
                    aria-label={paused ? "Play slideshow" : "Pause slideshow"}
                    onClick={() => pause(!paused)}
                  >
                    {paused ? <Play /> : <Pause />}
                  </button>
                  <div className="counter">
                    Partner {slide + 1} of {slides.length}
                  </div>
                  <button
                    aria-label="Previous story"
                    onClick={() => advance(-1)}
                  >
                    <ChevronLeft />
                  </button>
                  <button aria-label="Next story" onClick={() => advance(1)}>
                    <ChevronRight />
                  </button>
                </div>
              </>
            )}
            {p.gallery.length > 0 && !home && (
              <button className="photos" onClick={() => show(true)}>
                <Images /> Trip photos
              </button>
            )}
          </div>
          <section className="panel">
            <header>
              <Brand />
              {person && (
                <button onClick={() => open(null)}>
                  <ArrowLeft />
                  Back
                </button>
              )}
            </header>
            <Animated key={p.id + view + home}>
              <div className={home ? "welcome" : "profile"}>
                <div className="location enter">
                  <button
                    onClick={() =>
                      go(
                        "globe",
                        p.location === "Springfield, IL" ? "springfield" : p,
                      )
                    }
                  >
                    <MapPin />
                    {p.location}
                  </button>
                  {p === weekly && " · Partner of the week"}
                </div>
                {home ? (
                  <>
                    <h1 className="enter">{p.question || "Meet " + p.name}</h1>
                    <p className="enter">
                      {p.question && (
                        <>
                          Meet <strong>{p.name}</strong>, one of our{" "}
                          {partners.length} mission partners.
                        </>
                      )}
                      {!p.question && p.story}
                    </p>
                    <div className="actions enter">
                      <button className="primary" onClick={() => open(p)}>
                        <Hand />
                        Touch to meet{" "}
                        {p.name.length < 21 ? p.name : "our partner"}
                        <ArrowRight />
                      </button>
                      <button onClick={() => go("globe", p)}>
                        <Earth />
                        View on globe
                      </button>
                    </div>
                  </>
                ) : (
                  <>
                    <h1 className="enter">{p.name}</h1>
                    <p className="enter">{p.story}</p>
                    {(p.help || p.prayer) && (
                      <div className="extra enter">
                        <h2>{!p.help ? "Pray with us" : "How you can help"}</h2>
                        <p>{p.help || p.prayer}</p>
                      </div>
                    )}
                    <div className="qr enter">
                      <QRCodeSVG value={p.url} marginSize={4} level="M" />
                      <div>
                        <h2>Take this story with you</h2>Scan to open the church
                        profile on your phone.
                      </div>
                    </div>
                    <div className="actions">
                      {nextList.length > 1 && (
                        <button className="primary" onClick={next}>
                          Next {view === "home" ? p.type + " " : ""}partner
                          <ArrowRight />
                        </button>
                      )}
                      {view === "directory" && (
                        <button onClick={() => open(null)}>All partners</button>
                      )}
                    </div>
                  </>
                )}
              </div>
            </Animated>
            {nav}
          </section>
        </main>
      </>
    );
  }
  const filters = serving ? topics : scopes;
  const pages = Math.ceil(list.length / 8);
  return (
    <main className="browse">
      <header>
        <Brand />
        {view === "group" ? (
          <button onClick={() => go("globe")}>
            <ArrowLeft />
            Back to globe
          </button>
        ) : (
          <span>
            {list.length} {list.length === 1 ? "partner" : "partners"}
          </span>
        )}
      </header>
      <div className="heading">
        <h1>
          {serving
            ? "Serve locally"
            : view === "group"
              ? "Partners nearby"
              : "Meet our partners"}
        </h1>
        {view !== "group" && (
          <div className="filters">
            {filters.map((f) => (
              <button
                key={f}
                aria-pressed={f === filter}
                onClick={() => {
                  setPage(0);
                  setFilter(f);
                }}
              >
                {f}
              </button>
            ))}
          </div>
        )}
      </div>
      <Animated key={filter + page + view}>
        <div className="grid">
          {list.slice(page * 8, page * 8 + 8).map((m) => (
            <button
              className="tile enter"
              key={m.id}
              onClick={() =>
                inSpringfieldArea(m) && globeAvailable
                  ? go("globe", m)
                  : open(m)
              }
            >
              <img draggable={false} src={m.src} alt="" />
              <div>
                <span>{serving ? m.interests?.join(" · ") : m.location}</span>
                <strong>{m.name}</strong>
              </div>
            </button>
          ))}
        </div>
      </Animated>
      <footer>
        {nav}
        {pages > 1 && (
          <div className="pages">
            <button
              aria-label="Previous page"
              onClick={() => setPage((page + pages - 1) % pages)}
            >
              <ChevronLeft />
            </button>
            {page + 1} / {pages}
            <button
              aria-label="Next page"
              onClick={() => setPage((page + 1) % pages)}
            >
              <ChevronRight />
            </button>
          </div>
        )}
      </footer>
    </main>
  );
}
createRoot(document.getElementById("root")!).render(<App />);
