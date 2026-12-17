import { useEffect, useRef, useState } from "react";
import { X, Check } from "lucide-react";
import { choose, stats } from "./performance";
import { scales, type Setting } from "./quality";
import "./maintenance.css";

const options: Setting[] = [
  "Auto",
  ...(Object.keys(scales) as (keyof typeof scales)[]),
];
export default function Maintenance() {
  const dialog = useRef<HTMLDialogElement>(null);
  const [data, update] = useState(stats);
  useEffect(() => {
    const panel = dialog.current!;
    let taps = 0,
      first = 0,
      refresh = 0,
      timeout = 0;
    function reset() {
      clearTimeout(timeout);
      timeout = window.setTimeout(() => panel.close(), 90000);
    }
    function show() {
      update(stats());
      panel.showModal();
      reset();
      refresh = window.setInterval(() => update(stats()), 500);
    }
    function stop() {
      clearInterval(refresh);
      clearTimeout(timeout);
    }
    function key(e: KeyboardEvent) {
      if (e.key === "F9" && !e.repeat) {
        e.preventDefault();
        if (panel.open) panel.close();
        else show();
      } else if (panel.open) {
        e.stopPropagation();
        reset();
      }
    }
    function tap(e: PointerEvent) {
      if (panel.open) {
        reset();
        return;
      }
      if (
        !e.isPrimary ||
        e.clientY > innerHeight * 0.08 ||
        Math.abs(e.clientX - innerWidth / 2) > innerWidth * 0.06
      ) {
        taps = 0;
        return;
      }
      if (!taps || e.timeStamp - first > 3000) {
        first = e.timeStamp;
        taps = 0;
      }
      if (++taps === 5) {
        taps = 0;
        show();
      }
    }
    window.addEventListener("keydown", key, true);
    window.addEventListener("pointerdown", tap, true);
    panel.addEventListener("close", stop);
    return () => {
      stop();
      window.removeEventListener("keydown", key, true);
      window.removeEventListener("pointerdown", tap, true);
      panel.removeEventListener("close", stop);
    };
  }, []);
  return (
    <dialog
      ref={dialog}
      className="maintenance"
      aria-labelledby="maintenanceTitle"
    >
      <header>
        <h2 id="maintenanceTitle">Globe performance</h2>
        <button
          aria-label="Close maintenance"
          onClick={() => dialog.current?.close()}
        >
          <X />
        </button>
      </header>
      <div className="readings">
        <div>
          Globe<strong>{data.state ?? "Inactive"}</strong>
        </div>
        <div>
          Motion FPS<strong>{data.fps ?? "—"} / 30</strong>
        </div>
        <div>
          Globe pixels<strong>{data.size ?? "—"}</strong>
        </div>
      </div>
      <p>Graphics · {data.gpu ?? "Open the globe to check"}</p>
      <div className="modes" role="group" aria-label="Rendering quality">
        {options.map((mode) => (
          <button
            key={mode}
            aria-pressed={mode === data.setting}
            onClick={() => {
              choose(mode);
              update(stats());
            }}
          >
            {mode === data.setting && <Check />}
            {mode}
            <small>
              {mode === "Auto" ? "Adaptive" : scales[mode] * 100 + "%"}
            </small>
          </button>
        ))}
      </div>
      <p>
        {data.setting === "Auto"
          ? "Auto adjusts detail during movement and sharpens the globe at rest."
          : "Fixed quality applies only to the globe."}{" "}
        {data.saved
          ? "Saved in this browser."
          : "Session only. Storage unavailable."}
      </p>
      <footer>
        {location.protocol === "https:" && (
          <button
            onClick={() => {
              if (
                confirm(
                  "Switch this touchscreen to the original missions site?",
                )
              )
                location.replace("/classic/");
            }}
          >
            Original site
          </button>
        )}
        <button className="primary" onClick={() => dialog.current?.close()}>
          Done
        </button>
      </footer>
    </dialog>
  );
}
