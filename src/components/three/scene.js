import * as THREE from "three";

// Las tres escenas comparten un ciclo de vida. Cada una conserva su reloj
// local al salir de pantalla y solo redibuja a demanda en modo reducido.
export function mountScene(canvas, options, setStatus, build) {
  const context = canvas.getContext("webgl2", {
    alpha: true,
    antialias: true,
    powerPreference: "low-power",
  });
  if (!context) throw new Error("WebGL 2 unavailable");
  const renderer = new THREE.WebGLRenderer({ canvas, context, alpha: true });
  renderer.setClearColor(0, 0);
  const scene = new THREE.Scene();
  const host = canvas.parentElement.parentElement;
  const pointer = new THREE.Vector2();
  const target = new THREE.Vector2();
  const state = { ...options, canvas, scene, pointer, time: 0, delta: 0 };
  const view = build(state);
  const camera =
    view.camera ?? new THREE.OrthographicCamera(-5, 5, 5, -5, 0.1, 40);
  if (camera.isOrthographicCamera) camera.position.z = 12;

  let frame = 0;
  let last = 0;
  let visible = false;
  let lost = false;
  let disposed = false;

  function draw(delta = 0) {
    if (disposed || lost || !state.width) return;
    state.delta = delta;
    state.time += delta;
    pointer.lerp(target, 1 - Math.exp(-6 * delta));
    view.draw(state);
    renderer.render(scene, camera);
    if (!canvas.dataset.rendered) {
      canvas.dataset.rendered = "true";
      setStatus("ready");
    }
  }

  function resize() {
    const { clientWidth: width, clientHeight: height } = canvas;
    if (lost || !width || !height) return;
    const ratio = Math.min(
      devicePixelRatio,
      1.5,
      Math.sqrt(800000 / (width * height)),
    );
    state.width = width;
    state.height = height;
    renderer.setSize(
      Math.round(width * ratio),
      Math.round(height * ratio),
      false,
    );
    if (camera.isOrthographicCamera) {
      camera.top = (5 * height) / width;
      camera.bottom = -camera.top;
    } else {
      camera.aspect = width / height;
      camera.position.z = 8.6 / Math.min(1, camera.aspect);
    }
    camera.updateProjectionMatrix();
    draw();
  }

  function tick(now) {
    if (now - last >= 32) {
      draw(Math.min((now - last) / 1000, 0.08));
      last = now;
    }
    frame = requestAnimationFrame(tick);
  }

  function sync() {
    cancelAnimationFrame(frame);
    const active = visible && !document.hidden && !lost && !state.reduced;
    canvas.dataset.motion = active ? "running" : "paused";
    if (active) {
      last = performance.now();
      frame = requestAnimationFrame(tick);
    }
  }

  function move(event) {
    if (state.reduced || event.pointerType !== "mouse") return;
    const box = canvas.getBoundingClientRect();
    target.set(
      ((event.clientX - box.left) / box.width - 0.5) * 2,
      (0.5 - (event.clientY - box.top) / box.height) * 2,
    );
  }
  function leave() {
    target.set(0, 0);
  }
  function contextLost(event) {
    event.preventDefault();
    lost = true;
    sync();
    delete canvas.dataset.rendered;
    setStatus("fallback");
  }
  function contextRestored() {
    lost = false;
    resize();
    sync();
  }

  const sizing = new ResizeObserver(resize);
  const observer = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    sync();
  });
  sizing.observe(canvas);
  observer.observe(canvas);
  host.addEventListener("pointermove", move, { passive: true });
  host.addEventListener("pointerleave", leave);
  canvas.addEventListener("webglcontextlost", contextLost);
  canvas.addEventListener("webglcontextrestored", contextRestored);
  document.addEventListener("visibilitychange", sync);
  resize();

  return {
    update(next) {
      Object.assign(state, next);
      if (next.reduced) {
        leave();
        pointer.copy(target);
      }
      draw();
      sync();
    },
    turn(direction) {
      view.turn(direction);
      draw();
    },
    dispose() {
      disposed = true;
      cancelAnimationFrame(frame);
      sizing.disconnect();
      observer.disconnect();
      host.removeEventListener("pointermove", move);
      host.removeEventListener("pointerleave", leave);
      canvas.removeEventListener("webglcontextlost", contextLost);
      canvas.removeEventListener("webglcontextrestored", contextRestored);
      document.removeEventListener("visibilitychange", sync);
      view.dispose?.();
      const resources = new Set();
      scene.traverse((object) => {
        if (object.isInstancedMesh) resources.add(object);
        if (object.geometry) resources.add(object.geometry);
        if (object.material) resources.add(object.material);
      });
      resources.forEach((resource) => resource.dispose());
      renderer.dispose();
      delete canvas.dataset.rendered;
    },
  };
}
