import * as THREE from "three";
import { mountScene } from "./scene";
import { asterisk, finish } from "./studio";
import "./sculpture.css";

// El centro de cada sección se obtiene restando el radio sobre su normal.
// Así las nervaduras siguen exactamente la curva del nudo de Three.js.
function makeRibs(geometry) {
  const { tubularSegments, radialSegments, tube } = geometry.parameters;
  const { position, normal } = geometry.attributes;
  const centers = Array.from({ length: tubularSegments }, (_, i) => {
    const index = i * (radialSegments + 1);
    return new THREE.Vector3()
      .fromBufferAttribute(position, index)
      .addScaledVector(
        new THREE.Vector3().fromBufferAttribute(normal, index),
        -tube,
      );
  });
  const ribs = new THREE.InstancedMesh(
    new THREE.TorusGeometry(tube, 0.029, 8, 32),
    finish(0xff6830, 0.12),
    tubularSegments,
  );
  ribs.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  const frames = centers.map((point, i) => {
    const frame = new THREE.Object3D();
    frame.position.copy(point);
    frame.lookAt(centers[(i + 1) % centers.length]);
    return frame;
  });

  function wave(amount, time) {
    ribs.visible = amount > 0;
    if (!ribs.visible) return;
    frames.forEach((frame, index) => {
      const angle = (index / frames.length) * Math.PI * 2;
      const pulse = Math.sin(6 * angle - time * 2.5) * 0.5 + 0.5;
      const radius = 0.86 + amount * (0.25 + 0.33 * pulse);
      frame.scale.set(radius, radius, 1);
      frame.updateMatrix();
      ribs.setMatrixAt(index, frame.matrix);
    });
    ribs.instanceMatrix.needsUpdate = true;
  }
  return { ribs, wave };
}

function build(state) {
  const { scene, canvas } = state;
  const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 40);
  const knot = new THREE.Group();
  const geometry = new THREE.TorusKnotGeometry(0.86, 0.27, 144, 32, 2, 3);
  const shell = finish(0xff4c13, 0.03, true);
  const { ribs, wave } = makeRibs(geometry);
  knot.add(new THREE.Mesh(geometry, shell), ribs);
  scene.add(knot);

  const chrome = finish(0xe2e4e1, 1);
  const orange = finish(0xff5615);
  const ring = new THREE.Mesh(
    new THREE.TorusGeometry(2.02, 0.016, 8, 144),
    chrome,
  );
  const thread = new THREE.Mesh(
    new THREE.TorusGeometry(2.2, 0.007, 6, 144),
    orange,
  );
  const star = asterisk(orange);
  star.scale.setScalar(0.23);
  const satellite = new THREE.Mesh(
    new THREE.IcosahedronGeometry(0.205, 0),
    chrome,
  );
  const hoop = new THREE.Mesh(
    new THREE.TorusGeometry(0.17, 0.06, 16, 40),
    chrome,
  );
  const bead = new THREE.Mesh(new THREE.SphereGeometry(0.074, 20, 12), orange);
  scene.add(ring, thread, star, satellite, hoop);
  ring.add(bead);

  let turn = 0;
  let target = 0;
  let drag = null;
  function start(event) {
    if (state.reduced || !event.isPrimary || event.button !== 0) return;
    canvas.setPointerCapture(event.pointerId);
    drag = { id: event.pointerId, x: event.clientX, rotation: target };
  }
  function rotate(event) {
    if (drag?.id !== event.pointerId || state.reduced) return;
    target =
      drag.rotation +
      ((event.clientX - drag.x) / canvas.clientWidth) * Math.PI * 2;
  }
  function end() {
    drag = null;
  }
  canvas.addEventListener("pointerdown", start);
  canvas.addEventListener("pointermove", rotate);
  canvas.addEventListener("lostpointercapture", end);

  return {
    camera,
    turn(direction) {
      target += (direction * Math.PI) / 4;
    },
    draw({ theme, reduced, time, delta, progress, pointer }) {
      const p = reduced ? 0.55 : THREE.MathUtils.clamp(progress.get(), 0, 1);
      const { x, y } = pointer;
      turn = reduced
        ? target
        : THREE.MathUtils.damp(turn, target, drag ? 22 : 8, delta);
      const motion = THREE.MathUtils.smoothstep(p, 0.62, 0.85);
      const surface = THREE.MathUtils.smoothstep(p, 0.19, 0.5);
      shell.uniforms.surface.value = surface;
      shell.uniforms.paper.value.set(theme === "dark" ? 0x46352f : 0xffe5cc);
      knot.rotation.set(
        0.16 + p * 0.52 - y * 0.28,
        -0.4 + p * 0.92 + 0.35 * Math.sin(time * 0.32) + turn + x * 0.33,
        -0.23 + p * 0.7 + motion * Math.sin(time * 0.36) * 0.36,
      );
      knot.position.y = Math.sin(time * 0.85) * 0.055;
      wave(motion, time);
      ring.rotation.set(
        1.06 - 0.18 * y,
        -0.26 + 0.24 * x,
        0.5 - p * 1.25,
        "ZXY",
      );
      thread.rotation.set(
        0.84 + 0.23 * y,
        0.28 + 0.18 * x,
        -0.75 + p * 1.36,
        "ZXY",
      );
      const orbit = time * 0.44 + p * 4;
      bead.position.set(2.02 * Math.cos(orbit), 2.02 * Math.sin(orbit), 0);
      const swing = p * 0.72 + 0.25 * Math.sin(time * 0.57);
      star.position.set(-1.76 + swing * 0.48, 0.85 + swing * 0.78, 0.3);
      star.rotation.set(
        0.28 - y * 0.35,
        0.42 + x * 0.4,
        0.27 + time * 0.28 + p * 2,
      );
      satellite.position.set(1.85 - 0.25 * swing, 0.25 + swing, 0.35);
      satellite.rotation.set(0.2, time * 0.45, p * 2);
      hoop.position.set(
        -0.96 + swing * 2,
        -1.78 + 0.12 * Math.cos(orbit),
        0.18,
      );
      hoop.rotation.set(0.67, Math.sin(time * 0.58) * 0.7, 0.46);
      const stage = p < 1 / 3 ? "wireframe" : p < 2 / 3 ? "material" : "motion";
      if (canvas.dataset.stage !== stage) canvas.dataset.stage = stage;
    },
    dispose() {
      canvas.removeEventListener("pointerdown", start);
      canvas.removeEventListener("pointermove", rotate);
      canvas.removeEventListener("lostpointercapture", end);
    },
  };
}

export default function createSculpture(canvas, options, status) {
  return mountScene(canvas, options, status, build);
}
