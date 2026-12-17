// Independent of React and WebGL so staff can recover from a failed startup.
if (location.protocol === "https:") {
  let hold;
  let lastTouch = Date.now();
  const cancel = () => clearTimeout(hold);
  function classic() {
    cancel();
    if (confirm("Switch this touchscreen to the original missions site?"))
      location.replace("/classic/");
  }
  window.addEventListener("keydown", (e) => {
    lastTouch = Date.now();
    if (e.key === "F8" && !e.repeat) classic();
  });
  window.addEventListener(
    "pointerdown",
    (e) => {
      lastTouch = Date.now();
      cancel();
      if (
        e.isPrimary &&
        e.clientX < innerWidth * 0.06 &&
        e.clientY < innerHeight * 0.08
      )
        hold = setTimeout(classic, 5000);
    },
    true,
  );
  for (const event of ["pointerup", "pointercancel", "blur"])
    window.addEventListener(event, cancel, true);

  // Detect a production rollback even when the V2 bundle cannot start.
  const started = Date.now();
  window.addEventListener("load", () => {
    const bundle = document.querySelector('script[type="module"][src]');
    setInterval(async () => {
      try {
        const response = await fetch("/", { cache: "no-store" });
        if (!response.ok) return;
        const html = await response.text();
        if (html.includes("<title>Cherry Hills Missions Globe</title>"))
          location.replace("/");
        else if (
          bundle &&
          Date.now() - started > 12 * 3600000 &&
          Date.now() - lastTouch > 300000 &&
          html.includes('id="root"') &&
          !html.includes(bundle.getAttribute("src"))
        )
          location.reload();
      } catch {
        // Keep the current tour running offline.
      }
    }, 60000);
  });
}
