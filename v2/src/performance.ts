import { quality, scales, type Setting } from "./quality";

const key = "missions.globe.mode";
function read(): Setting {
  try {
    const value = localStorage.getItem(key);
    if (value && Object.hasOwn(scales, value)) return value as Setting;
  } catch {
    /* Browser storage is optional. */
  }
  return "Auto";
}
let setting = read();
let saved = true;
let active: ReturnType<typeof monitor> | undefined;
export function choose(value: Setting) {
  setting = value;
  try {
    localStorage.setItem(key, value);
    saved = true;
  } catch {
    saved = false;
  }
  active?.apply();
}
export function stats() {
  return { setting, saved, ...active?.report() };
}

export function monitor(map: any) {
  const { camera, scene, canvas } = map;
  const adaptive = quality();
  const gl = canvas.getContext("webgl2") || canvas.getContext("webgl");
  const info = gl?.getExtension("WEBGL_debug_renderer_info");
  const gpu = info
    ? gl.getParameter(info.UNMASKED_RENDERER_WEBGL)
    : "Unavailable";
  let visible = false,
    moving = false,
    frames = 0,
    start = 0,
    fps: number | null = null;
  map.targetFrameRate = 30;
  function apply() {
    const scale = adaptive.scale(setting, moving);
    if (map.resolutionScale !== scale) {
      map.resolutionScale = scale;
      scene.requestRender();
    }
    scene.globe.maximumScreenSpaceError =
      moving && setting !== "High" ? 2 : 1.25;
    frames = 0;
    fps = null;
  }
  function motion(value: boolean) {
    moving = value;
    apply();
  }
  camera.moveStart.addEventListener(() => motion(true));
  camera.moveEnd.addEventListener(() => motion(false));
  scene.postRender.addEventListener(() => {
    if (!visible || !moving || document.hidden) return;
    const now = performance.now();
    if (!frames) start = now;
    frames++;
    if (now - start < 1200) return;
    const rate = ((frames - 1) * 1000) / (now - start);
    frames = 0;
    if (setting === "Auto") {
      adaptive.sample(rate);
      if (map.resolutionScale !== adaptive.scale(setting, true)) apply();
    }
    fps = Math.round(rate);
  });
  apply();
  const controller = {
    apply,
    show(value: boolean) {
      visible = value;
      // Cesium can start moving before the hidden render loop stops.
      // Only moveEnd should clear that state when the loop resumes.
      if (!visible) {
        frames = 0;
        fps = null;
      }
    },
    report: () => ({
      gpu,
      fps,
      state: !visible ? "Paused" : moving ? "Moving" : "At rest",
      size: visible ? canvas.width + " × " + canvas.height : "—",
    }),
    dispose() {
      if (active === controller) active = undefined;
    },
  };
  active = controller;
  return controller;
}
