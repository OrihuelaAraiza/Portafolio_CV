import * as THREE from "three";
import { mountScene } from "./scene";
import { asterisk, finish } from "./studio";

function build({ scene }) {
  const orange = finish(0xff4c11);
  const chrome = finish(0xe9eaf0, 1);
  const star = asterisk(orange);
  const ring = new THREE.Mesh(
    new THREE.TorusGeometry(0.54, 0.165, 32, 64),
    chrome,
  );
  const sphere = new THREE.SphereGeometry(1, 32, 20);
  const beads = [
    new THREE.Mesh(sphere, orange),
    new THREE.Mesh(sphere, chrome),
    new THREE.Mesh(sphere, orange),
  ];
  star.scale.setScalar(1.09);
  beads[0].scale.setScalar(0.28);
  beads[1].scale.setScalar(0.24);
  beads[2].scale.setScalar(0.105);
  scene.add(star, ring, ...beads);

  return {
    draw({ pointer, width, height, time, reduced, progress }) {
      const scroll = reduced ? 0 : progress.get();
      const y = (10 * height) / width;
      const float = Math.sin(time * 1.08);
      const { x: px, y: py } = pointer;
      // Las piezas ocupan los márgenes de las capturas, incluso en móvil.
      star.position.set(
        3.56 + 0.14 * px,
        -0.275 * y + 0.16 * float + 0.2 * py + scroll,
        0,
      );
      star.rotation.set(
        0.38 - 0.38 * py,
        -0.54 + 0.42 * px + 0.16 * float,
        0.23 + time * 0.16 + 2.4 * scroll,
      );
      ring.position.set(
        -0.94 - 0.22 * px,
        0.213 * y - 0.12 * float - 0.14 * py + scroll * 0.42,
        0,
      );
      ring.rotation.set(
        0.75 - py * 0.55 + Math.sin(time * 0.9) * 0.3,
        0.48 + 0.55 * px,
        0.4 + time * 0.24 - 3 * scroll,
      );
      ring.scale.setScalar(width < 420 ? 0.82 : 1);
      beads[0].position.set(
        -4.38 + 0.14 * float,
        -0.13 * y + 0.34 * px + scroll * 0.6,
        0,
      );
      beads[1].position.set(
        4.25 - 0.15 * px,
        0.21 * y + 0.26 * Math.cos(time + py),
        0,
      );
      beads[2].position.set(
        -0.43 + 0.18 * px,
        -0.408 * y + 0.09 * Math.cos(time) + scroll,
        0,
      );
    },
  };
}

export default function createHero(canvas, options, status) {
  return mountScene(canvas, options, status, build);
}
