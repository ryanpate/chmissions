import { monitor } from "./performance";
import { useEffect, useRef, useState } from "react";
import labels from "./streets.json";
import type { Destination } from "./data";
import { placeNames, overlaps, type Pin } from "./pinLabels";
import gsap from "gsap";
import { MapPin, Plus, Minus, LocateFixed } from "lucide-react";
import { partners, inSpringfieldArea, springfield, type Partner } from "./data";
declare global {
  interface Window {
    Cesium: any;
    CESIUM_BASE_URL: string;
  }
}
let loading: Promise<void> | undefined;
function load() {
  if (!loading)
    loading = new Promise<void>((resolve, reject) => {
      window.CESIUM_BASE_URL = "/cesium/";
      const script = document.createElement("script");
      script.src = "/cesium/Cesium.js";
      script.onload = () => resolve();
      script.onerror = () => {
        loading = undefined;
        reject();
      };
      document.head.append(script);
    });
  return loading;
}
function partnerHeight(partner: Partner) {
  if (inSpringfieldArea(partner)) return 9800;
  if (partner.type === "regional") return 3600000;
  return 4400000;
}

export default function Globe({
  mode,
  focus,
  departure,
  finishTour,
  takeControl,
  unavailable,
  select,
  browse,
}: {
  mode: "hidden" | "rotate" | "explore";
  focus: Destination;
  departure: Partner | null;
  finishTour: () => void;
  takeControl: (partner?: Destination) => void;
  unavailable: () => void;
  select: (items: Partner[]) => void;
  browse: () => void;
}) {
  const metrics = useRef<ReturnType<typeof monitor> | null>(null);
  const target = useRef<HTMLDivElement>(null),
    viewer = useRef<any>(null);
  const [failed, fail] = useState(false),
    [pins, setPins] = useState<Pin[]>([]);
  const streetNames = useRef<HTMLDivElement>(null);
  const [cityView, setCityView] = useState(false);
  const [hint, hints] = useState(true);
  const [ready, setReady] = useState(false);
  const [highlight, setHighlight] = useState<Partner | null>(null);
  const previousMode = useRef(mode);
  const focusedPartner = useRef<Partner | null>(null);
  const rotating = mode === "rotate";
  useEffect(() => {
    if (mode !== "explore") return;
    hints(true);
    const timer = setTimeout(() => hints(false), 9000);
    return () => clearTimeout(timer);
  }, [mode]);
  useEffect(() => {
    if (failed) unavailable();
  }, [failed]);
  useEffect(() => {
    if (!ready || failed) return;
    const map = viewer.current;
    const C = window.Cesium;
    const { camera, scene } = map;
    metrics.current?.show(mode !== "hidden");
    map.useDefaultRenderLoop = mode !== "hidden";
    const previous = previousMode.current;
    previousMode.current = mode;
    if (mode === "hidden") {
      if (previous === "explore") {
        reset();
        focusedPartner.current = null;
        setHighlight(null);
      }
      return;
    }
    map.clock.currentTime = C.JulianDate.now();
    scene.requestRender();
    const highlightPartner = (partner: Partner | null) => {
      focusedPartner.current = partner;
      setHighlight(partner);
      scene.requestRender();
    };
    if (focus === "springfield") {
      highlightPartner(null);
      flyToCity();
      return () => {
        if (!map.isDestroyed()) camera.cancelFlight();
      };
    }
    highlightPartner(departure ?? focus);
    if (!focus) return;
    const height = partnerHeight(focus);
    if (departure) {
      // Resume at the previous landing, including its zoom level.
      const pose = {
        lng: departure.lng,
        lat: departure.lat,
        logHeight: Math.log(partnerHeight(departure)),
      };
      const position = () => {
        camera.setView({
          destination: C.Cartesian3.fromDegrees(
            pose.lng,
            pose.lat,
            Math.exp(pose.logHeight),
          ),
        });
        scene.requestRender();
      };
      position();
      const delta = ((focus.lng - departure.lng + 540) % 360) - 180;
      const distance = Math.hypot(delta, focus.lat - departure.lat);
      // Nearby stops share almost the same view. Drift a little on the
      // way out so the turn still reads without moving either endpoint.
      const drift = Math.max(0, 12 - distance) * (delta < 0 ? 1 : -1);
      const turn = Math.max(3.5, distance / 19);
      const pullBack = inSpringfieldArea(departure) ? 4.7 : 2.9;
      const turnStart = pullBack + 0.35;
      const tour = gsap
        .timeline({ onUpdate: position })
        .to(
          pose,
          {
            logHeight: Math.log(16600000),
            lng: departure.lng + drift,
            duration: pullBack,
            ease: "sine.inOut",
          },
          0.35,
        )
        .call(() => highlightPartner(focus), [], turnStart)
        .to(
          pose,
          {
            lng: departure.lng + delta,
            lat: focus.lat,
            duration: turn,
            ease: "sine.inOut",
          },
          turnStart,
        )
        .to(
          pose,
          {
            logHeight: Math.log(height),
            duration: inSpringfieldArea(focus) ? 4.7 : 2.8,
            ease: "sine.inOut",
          },
          "-=0.7",
        )
        .call(finishTour, [], "+=1.5");
      return () => {
        tour.kill();
      };
    }
    camera.flyTo({
      destination: C.Cartesian3.fromDegrees(focus.lng, focus.lat, height),
      duration: matchMedia("(prefers-reduced-motion: reduce)").matches
        ? 0
        : inSpringfieldArea(focus)
          ? 3.8
          : 2.6,
      easingFunction: C.EasingFunction.CUBIC_IN_OUT,
    });
    return () => {
      if (!map.isDestroyed()) camera.cancelFlight();
    };
  }, [ready, mode, focus, departure, failed]);
  function interrupt() {
    viewer.current?.camera.cancelFlight();
    if (rotating) takeControl();
  }
  function flyToCity() {
    viewer.current?.camera.flyTo({
      destination: window.Cesium.Cartesian3.fromDegrees(-89.647, 39.729, 34500),
      duration: matchMedia("(prefers-reduced-motion: reduce)").matches
        ? 0
        : 3.4,
    });
  }
  const showSpringfield = () =>
    focus === "springfield" ? flyToCity() : takeControl("springfield");
  const reset = () =>
    viewer.current?.camera.setView({
      destination: window.Cesium.Cartesian3.fromDegrees(-72, 30, 16600000),
    });
  useEffect(() => {
    let disposed = false;

    load()
      .then(() => {
        if (disposed) return;
        const C = window.Cesium;
        const map = new C.CesiumWidget(target.current, {
          imageryProvider: new C.UrlTemplateImageryProvider({
            url: "/day/{z}/{y}/{x}.jpg",
            tilingScheme: new C.GeographicTilingScheme(),
            tileWidth: 512,
            tileHeight: 512,
            maximumLevel: 4,
            credit: "NASA Earth Observatory / Blue Marble",
          }),
          skyAtmosphere: new C.SkyAtmosphere(),
          useBrowserRecommendedResolution: false,
          requestRenderMode: true,
          maximumRenderTimeChange: 30,
          showRenderLoopErrors: false,
        });
        viewer.current = map;
        metrics.current = monitor(map);
        const { scene, camera } = map;
        map.clock.currentTime = C.JulianDate.now();
        map.clock.shouldAnimate = true;
        scene.globe.enableLighting = true;
        scene.globe.dynamicAtmosphereLighting = true;
        scene.globe.dynamicAtmosphereLightingFromSun = true;
        const night = scene.imageryLayers.addImageryProvider(
          new C.UrlTemplateImageryProvider({
            url: "/night/{z}/{y}/{x}.jpg",
            tilingScheme: new C.GeographicTilingScheme(),
            tileWidth: 512,
            tileHeight: 512,
            maximumLevel: 3,
            credit: "NASA Earth Observatory / Black Marble 2016",
          }),
        );
        night.dayAlpha = 0;
        night.nightAlpha = 1;
        night.brightness = 4;
        const streets = scene.imageryLayers.addImageryProvider(
          new C.SingleTileImageryProvider({
            url: "/springfield.webp",
            rectangle: C.Rectangle.fromDegrees(-89.89, 39.59, -89.41, 39.96),
            credit: "Roads and water · U.S. Census Bureau TIGER/Line 2025",
          }),
        );
        streets.alpha = 0;
        scene.backgroundColor = C.Color.fromCssColorString("#04171e");
        scene.renderError.addEventListener(() => fail(true));
        map.canvas.addEventListener("webglcontextlost", () => fail(true));
        Object.assign(scene.screenSpaceCameraController, {
          enableTilt: false,
          enableLook: false,
          minimumZoomDistance: 3200,
          maximumZoomDistance: 18500000,
        });
        reset();
        setReady(true);
        const points = partners.map((m) =>
          C.Cartesian3.fromDegrees(m.lng, m.lat),
        );
        const occluder = new C.EllipsoidalOccluder(
          C.Ellipsoid.WGS84,
          camera.positionWC,
        );
        const lines = scene.primitives.add(new C.PolylineCollection());
        for (const m of partners.filter((m) => m.type === "global")) {
          const route = new C.EllipsoidGeodesic(
            C.Cartographic.fromDegrees(-89.65, 39.8),
            C.Cartographic.fromDegrees(m.lng, m.lat),
          );
          const positions = Array.from({ length: 61 }, (_, i) => {
            const c = route.interpolateUsingFraction(i / 60);
            return C.Cartesian3.fromRadians(
              c.longitude,
              c.latitude,
              Math.sin((Math.PI * i) / 60) * 350000 + 1000,
            );
          });
          lines.add({
            positions,
            width: 2,
            material: C.Material.fromType("Color", {
              color: C.Color.fromCssColorString("#ffe1a580"),
            }),
          });
        }
        const labelPoints = labels.map((l) =>
          C.Cartesian3.fromDegrees(l.lng, l.lat),
        );
        let localView = false;
        scene.preUpdate.addEventListener(() => {
          const { longitude, latitude, height } = camera.positionCartographic;
          const nearCity =
            Math.abs(C.Math.toDegrees(longitude) + 89.65) < 0.2 &&
            Math.abs(C.Math.toDegrees(latitude) - 39.775) < 0.15;
          const close = nearCity && height < 44000;
          streets.alpha = nearCity
            ? C.Math.clamp((54000 - height) / 18000, 0, 1)
            : 0;
          lines.show = height > 140000;
          scene.globe.enableLighting = !close;
          scene.screenSpaceCameraController.minimumZoomDistance = nearCity
            ? 3200
            : Math.min(2800000, Math.max(3200, height));
          if (close !== localView) {
            localView = close;
            setCityView(close);
          }
        });
        let last = "";
        scene.postRender.addEventListener(() => {
          occluder.cameraPosition = camera.positionWC;
          const groups: Pin[] = [];
          points.forEach((pt, i) => {
            if (!occluder.isPointVisible(pt)) return;
            const pos = C.SceneTransforms.wgs84ToWindowCoordinates(scene, pt);
            if (!pos) return;
            const x = Math.round(pos.x),
              y = Math.round(pos.y);
            if (x < 0 || y < 0 || x > innerWidth || y > innerHeight) return;
            const near = groups.find(
              (g) => Math.hypot(g.x - x, g.y - y) < innerWidth * 0.038,
            );
            if (near) {
              near.items.push(partners[i]);
              if (partners[i] === focusedPartner.current) {
                near.x = x;
                near.y = y;
              }
            } else groups.push({ x, y, items: [partners[i]] });
          });
          if (localView && streetNames.current) {
            const placed: { x: number; y: number }[] = [];
            const unit = innerWidth / 100;
            placeNames(groups, unit, !!focusedPartner.current);
            labelPoints.forEach((point, i) => {
              const el = streetNames.current!.children[i] as HTMLElement;
              const pos = C.SceneTransforms.wgs84ToWindowCoordinates(
                scene,
                point,
              );
              if (!pos) {
                el.hidden = true;
                return;
              }
              const { x, y } = pos;
              el.hidden =
                (x < 31 * unit && y < 17 * unit) ||
                x < 5 * unit ||
                x > innerWidth - 5 * unit ||
                y < unit ||
                y > innerHeight - 6 * unit ||
                groups.some(
                  (g) =>
                    Math.hypot(g.x - x, g.y - y) < 5 * unit ||
                    (g.label &&
                      overlaps(g.label, {
                        x: x - 5 * unit,
                        y: y - 2 * unit,
                        width: 10 * unit,
                        height: 4 * unit,
                      })),
                ) ||
                placed.some(
                  (l) =>
                    Math.abs(l.x - x) < 11 * unit &&
                    Math.abs(l.y - y) < 4 * unit,
                );
              if (el.hidden) return;
              placed.push({ x, y });
              el.style.transform =
                "translate(" +
                x +
                "px," +
                y +
                "px) translate(-50%,-50%) rotate(" +
                labels[i].angle +
                "deg)";
            });
          }
          const key = groups
            .map((g) =>
              [
                g.x,
                g.y,
                g.label?.x,
                g.label?.y,
                ...g.items.map((m) => m.id),
              ].join(","),
            )
            .join("|");
          if (last !== key) {
            setPins(groups);
            last = key;
          }
        });
      })
      .catch((e) => {
        console.error(e);
        if (!disposed) fail(true);
      });
    return () => {
      disposed = true;

      const map = viewer.current;
      if (map) {
        metrics.current?.dispose();
        map.destroy();
        viewer.current = null;
      }
    };
  }, []);
  const zoom = (dir: number) => {
    interrupt();
    const c = viewer.current?.camera;
    if (c) c.zoomIn(c.positionCartographic.height * dir);
  };
  return (
    <>
      <div
        ref={target}
        className="map"
        onPointerDownCapture={interrupt}
        onWheelCapture={interrupt}
      />
      {failed ? (
        <div className="fail">
          <h1>Globe unavailable</h1>
          <button onClick={browse}>Browse all partners</button>
        </div>
      ) : (
        <>
          {highlight ? (
            <div className="intro destination">
              {rotating && (
                <div className="upNext">
                  {highlight === departure ? "Leaving" : "Up next"}
                </div>
              )}
              <h1>{highlight.name}</h1>
              <p>{highlight.location}</p>
              {rotating ? (
                <p>Touch the globe to explore</p>
              ) : (
                <button className="primary" onClick={() => select([highlight])}>
                  View story
                </button>
              )}
            </div>
          ) : (
            <div className="intro">
              <h1>{cityView ? "Springfield area" : "Where we serve"}</h1>
              {rotating ? (
                <p>Touch the globe to explore</p>
              ) : (
                hint &&
                !cityView && (
                  <p>
                    Drag to spin. Pinch to zoom. Tap a pin to meet a partner.
                  </p>
                )
              )}
            </div>
          )}
          <div
            ref={streetNames}
            hidden={!cityView}
            aria-hidden="true"
            className="streetNames"
          >
            {labels.map((l, i) => (
              <span key={i}>{l.text}</span>
            ))}
          </div>
          {cityView && (
            <svg className="leaders" aria-hidden="true">
              {pins.map(
                ({ x, y, label, items }) =>
                  label && (
                    <line
                      key={items[0].id}
                      x1={x}
                      y1={y}
                      x2={label.x > x ? label.x : label.x + label.width}
                      y2={Math.max(
                        label.y + (1.6 * innerWidth) / 100,
                        Math.min(
                          y,
                          label.y + label.height - (1.6 * innerWidth) / 100,
                        ),
                      )}
                    />
                  ),
              )}
            </svg>
          )}
          <div className="pins">
            {pins.map((g) => {
              const selected = highlight && g.items.includes(highlight);
              const items =
                (rotating || cityView) && selected ? [highlight] : g.items;
              const cityCluster =
                !cityView && items.length > 1 && items.some(inSpringfieldArea);
              const partner = items.length === 1 ? items[0] : null;
              function activatePin() {
                if (cityCluster) return showSpringfield();
                if (
                  partner &&
                  inSpringfieldArea(partner) &&
                  partner !== highlight &&
                  !rotating
                )
                  return takeControl(partner);
                select(items);
              }
              return (
                <div key={g.items[0].id}>
                  {cityView && g.label && (
                    <div
                      className="partnerNames"
                      style={{
                        left: g.label.x,
                        top: g.label.y,
                        width: g.label.width,
                        height: g.label.height,
                      }}
                    >
                      {g.items.map((m) => (
                        <button
                          key={m.id}
                          className={highlight === m ? "namedFocus" : ""}
                          onClick={() =>
                            m === highlight ? select([m]) : takeControl(m)
                          }
                        >
                          {m.name}
                        </button>
                      ))}
                    </div>
                  )}
                  <button
                    className={selected ? "pin focused" : "pin"}
                    aria-label={
                      cityCluster
                        ? "Zoom to Springfield"
                        : items.map((p) => p.name).join(", ")
                    }
                    style={{
                      transform:
                        "translate(-50%,-50%) translate(" +
                        g.x +
                        "px," +
                        g.y +
                        "px)",
                    }}
                    onClick={activatePin}
                  >
                    {items.length > 1 ? items.length : <MapPin />}
                  </button>
                </div>
              );
            })}
          </div>
          {!rotating && ready && (
            <button
              className="cityButton"
              onClick={
                cityView && !highlight
                  ? () => select(springfield)
                  : showSpringfield
              }
            >
              <MapPin />
              {cityView && !highlight
                ? "Local partners (" + springfield.length + ")"
                : "Springfield"}
            </button>
          )}
          <div className="maptools">
            <button aria-label="Zoom in" onClick={() => zoom(0.36)}>
              <Plus />
            </button>
            <button aria-label="Zoom out" onClick={() => zoom(-0.55)}>
              <Minus />
            </button>
            <button
              aria-label="Reset globe"
              onClick={() => {
                interrupt();
                if (!rotating) takeControl();
                focusedPartner.current = null;
                setHighlight(null);
                reset();
              }}
            >
              <LocateFixed />
            </button>
          </div>
        </>
      )}
    </>
  );
}
