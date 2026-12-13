import { useScene } from "./useScene";

const loadOrbit = () => import("./createLoopOrbit");

export default function LoopOrbit({ chapter }) {
  const { canvas, status } = useScene(loadOrbit, { chapter });
  return (
    <div className="loop-orbit" aria-hidden="true" data-scene-status={status}>
      <span className="loop-orbit-fallback" />
      <canvas ref={canvas} />
    </div>
  );
}
