import * as THREE from "three";
import { mountScene } from "./scene";
import { finish } from "./studio";

// Perfil de Loopy, la mascota de la captura. El anillo pasa por delante
// de la base y por detrás de los ojos.
function makeLoopy() {
  const mascot = new THREE.Group();
  const profile = new THREE.SplineCurve(
    [
      [0, -0.9],
      [0.72, -0.87],
      [0.9, -0.78],
      [0.9, -0.5],
      [0.78, 0.14],
      [0.58, 0.62],
      [0.32, 0.9],
      [0, 1],
    ].map(([x, y]) => new THREE.Vector2(x, y)),
  );
  const body = new THREE.Mesh(
    new THREE.LatheGeometry(profile.getPoints(40), 48),
    new THREE.MeshStandardMaterial({ color: 0xff513e, roughness: 0.55 }),
  );
  const orbit = new THREE.Mesh(
    new THREE.TorusGeometry(1.3, 0.017, 8, 96),
    new THREE.MeshBasicMaterial({ color: 0xfff4d7 }),
  );
  orbit.rotation.x = -1.29;
  orbit.position.y = -0.23;
  mascot.add(body, orbit);

  const sphere = new THREE.SphereGeometry(1, 24, 16);
  const white = new THREE.MeshStandardMaterial({ color: 0xfff8e9 });
  const ink = new THREE.MeshBasicMaterial({ color: 0x171525 });
  const glint = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const eyes = [
    [0, 0.45, 0.62],
    [-0.36, -0.13, 0.76],
    [0.36, -0.13, 0.76],
  ].map(([x, y, z]) => {
    const eye = new THREE.Mesh(sphere, white);
    eye.position.set(x, y, z);
    eye.scale.setScalar(0.26);
    const pupil = new THREE.Mesh(sphere, ink);
    pupil.position.z = 0.84;
    pupil.scale.set(0.48, 0.58, 0.25);
    const dot = new THREE.Mesh(sphere, glint);
    dot.scale.setScalar(0.2);
    dot.position.set(-0.33, 0.35, 0.9);
    pupil.add(dot);
    eye.add(pupil);
    mascot.add(eye);
    return eye;
  });
  return { mascot, eyes };
}

const positions = { welcome: -1, resume: 0, journey: 1 };

function build({ scene, chapter }) {
  const { mascot, eyes } = makeLoopy();
  const key = new THREE.DirectionalLight(0xfff6df, 2.45);
  key.position.set(-2, 4, 3);
  scene.add(mascot, key, new THREE.HemisphereLight(0xfffaff, 0xffd3bb, 1.75));

  const track = new THREE.Group();
  const path = new THREE.CatmullRomCurve3(
    Array.from({ length: 16 }, (_, i) => {
      const angle = (i / 16) * Math.PI * 2;
      return new THREE.Vector3(
        4.46 * Math.cos(angle),
        3.45 * Math.sin(angle),
        Math.sin(angle * 2) * 0.48,
      );
    }),
    true,
  );
  const line = new THREE.MeshBasicMaterial({
    transparent: true,
    opacity: 0.68,
  });
  const tube = new THREE.TubeGeometry(path, 160, 0.013, 6, true);
  const first = new THREE.Mesh(tube, line);
  const second = new THREE.Mesh(tube, line);
  second.rotation.set(0.48, 0, 1.08, "ZXY");
  track.add(first);
  scene.add(track, second);

  const bead = new THREE.SphereGeometry(1, 24, 16);
  const colors = [0xff5833, 0xaba0ff, 0xffc134].map((color) => finish(color));
  const beads = Array.from({ length: 6 }, (_, i) => {
    const ball = new THREE.Mesh(bead, colors[i % 3]);
    ball.scale.setScalar([0.16, 0.25, 0.12][i % 3]);
    (i < 3 ? track : second).add(ball);
    return ball;
  });

  let step = positions[chapter];
  return {
    draw({ time, delta, reduced, chapter, theme, pointer, width }) {
      step = reduced
        ? positions[chapter]
        : THREE.MathUtils.damp(step, positions[chapter], 5, delta);
      const bob = Math.sin(time * 1.5);
      const { x, y } = pointer;
      line.color.set(theme === "dark" ? 0xe2b28b : 0xbc906f);
      track.rotation.set(0.72 + 0.2 * y, 0.15 * x, -0.42 + 0.55 * step, "ZXY");
      second.rotation.z = 0.86 - 0.46 * step + 0.09 * bob - 0.12 * x;
      beads.forEach((ball, i) => {
        const phase = i < 3 ? time * 0.025 : 0.58 - time * 0.019;
        // La segunda órbita avanza en sentido inverso, incluso en visitas largas.
        const u = THREE.MathUtils.euclideanModulo(
          phase + i / 3 + 0.09 * step,
          1,
        );
        path.getPointAt(u, ball.position);
      });

      const small = width < 470;
      mascot.scale.setScalar(small ? 0.72 : 0.85);
      mascot.position.set(
        small ? -3.98 : -3.6 + x * 0.16,
        1.1 + 0.19 * bob - 1.65 * step + 0.25 * y,
        2,
      );
      mascot.rotation.set(
        -0.17 * y,
        0.24 + 0.26 * x,
        0.2 + 0.09 * bob - 0.26 * step,
      );
      const blink = reduced
        ? 1
        : 1 - 0.91 * Math.pow(Math.max(0, Math.sin(time * 1.4)), 300);
      eyes.forEach((eye) => {
        eye.rotation.set(-0.28 * y, 0.16 + 0.33 * x, 0);
        eye.scale.y = 0.26 * blink;
      });
    },
  };
}

export default function createLoopOrbit(canvas, options, status) {
  return mountScene(canvas, options, status, build);
}
