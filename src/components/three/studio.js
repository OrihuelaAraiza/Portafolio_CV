import * as THREE from "three";

// Reflejos de estudio en espacio de cámara. Las bandas simulan los paneles
// blancos y negros de una caja de luz sin descargar un mapa de entorno.
export function finish(color, metal = 0, knot = false) {
  return new THREE.ShaderMaterial({
    defines: knot ? { KNOT: 1 } : {},
    uniforms: {
      surface: { value: 1 },
      paper: { value: new THREE.Color() },
      paint: { value: new THREE.Color(color) },
      metal: { value: metal },
    },
    vertexShader: /* glsl */ `
      varying vec3 vNormal;
      varying vec3 vEye;
      varying vec3 vPosition;
      varying vec2 vUv;
      void main() {
        vUv = uv;
        #include <beginnormal_vertex>
        #include <defaultnormal_vertex>
        #include <begin_vertex>
        #include <project_vertex>
        vNormal = transformedNormal;
        vPosition = mvPosition.xyz;
        vEye = isOrthographic ? vec3(0., 0., 1.) : -mvPosition.xyz;
      }`,
    fragmentShader: /* glsl */ `
      varying vec3 vNormal;
      varying vec3 vEye;
      varying vec3 vPosition;
      varying vec2 vUv;
      uniform vec3 paint;
      uniform float metal;
      #ifdef KNOT
        uniform float surface;
        uniform vec3 paper;
      #endif

      float strip(float distance, float width, float blur) {
        return 1. - smoothstep(width - blur, width + blur, abs(distance));
      }
      void main() {
        vec3 n = normalize(vNormal);
        vec3 eye = normalize(vEye);
        vec3 r = reflect(-eye, n);
        float rim = pow(1. - clamp(dot(n, eye), 0., 1.), 3.);
        float key = max(0., dot(n, normalize(vec3(-.52, .78, .45))));
        float light = r.y + .27 * r.x - .16 * r.z;
        float top = strip(light - .72, .13, .15) * (1. - smoothstep(-.9, .3, r.x));
        float side = strip(r.x - .83 + r.y * .16, .065, .11);
        float bounce = strip(light + .86, .18, .21);
        vec3 gloss = paint * (.51 + .76 * key + .26 * n.y);
        gloss += vec3(1., .33, .095) * (.24 * bounce + .4 * rim);
        gloss += vec3(1., .89, .75) * (.82 * top + .32 * side);
        float reflection = .08 + .68 * smoothstep(-.22, .8, light)
          + .3 * bounce + .65 * top + .7 * side
          - .21 * strip(light + .02, .085, .1)
          - .36 * strip(r.x + .84, .06, .12);
        vec3 chrome = paint * max(.022, reflection) + rim * .55;
        gloss *= 1. + .25 * clamp(vPosition.y * .35 - vPosition.x * .35, -1., 1.);
        vec3 color = mix(gloss, chrome, metal);
        #ifdef KNOT
          // Retícula antialias sobre las coordenadas del nudo. Una franja
          // estrecha recorre la malla al pasar al material lacado.
          vec2 grid = vUv * vec2(68., 12.);
          vec2 lines = abs(fract(grid - .5) - .5) / max(fwidth(grid), vec2(.0001));
          float wire = 1. - smoothstep(.15, .95, min(lines.x, lines.y));
          vec3 sketch = mix(paper * (.55 + .52 * key), paint, wire * .94 + rim * .06);
          float sweep = surface * 2.15 - .08 - vUv.x * 2.;
          color = mix(sketch, color, smoothstep(-.045, .045, sweep));
          color += vec3(1., .46, .19) * strip(sweep, .012, .012);
        #endif
        gl_FragColor = vec4(color, 1.);
        #include <colorspace_fragment>
      }`,
  });
}

export function asterisk(material) {
  const outline = new THREE.Shape();
  const step = Math.PI / 4;
  for (let i = 0; i < 8; i++) {
    const a = step * i;
    const point = (x, y) => [
      Math.cos(a) * x - Math.sin(a) * y,
      Math.sin(a) * x + Math.cos(a) * y,
    ];
    if (i === 0) outline.moveTo(...point(1, -0.092));
    else outline.lineTo(...point(1, -0.092));
    outline.lineTo(...point(1, 0.092));
    outline.lineTo(...point(0.092 / Math.tan(step / 2), 0.092));
  }
  outline.closePath();
  const geometry = new THREE.ExtrudeGeometry(outline, {
    depth: 0.24,
    bevelThickness: 0.055,
    bevelSize: 0.055,
    bevelSegments: 6,
  });
  geometry.center();
  return new THREE.Mesh(geometry, material);
}
