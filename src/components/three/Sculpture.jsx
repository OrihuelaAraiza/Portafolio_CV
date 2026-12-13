import { useLanguage } from "@/hooks/useLanguage";
import { ArrowRight } from "lucide-react";
import { useScene } from "./useScene";
import Asterisk from "@/components/portfolio/Asterisk";

const loadSculpture = () => import("./createSculpture");

export default function Sculpture({ progress }) {
  const { t } = useLanguage();
  const { canvas, status, engine } = useScene(loadSculpture, { progress });
  return (
    <div className="sculpture-container" data-scene-status={status}>
      <canvas
        ref={canvas}
        aria-label={t(
          "Escultura 3D de un nudo orbital, con anillos y formas geométricas",
        )}
        role="img"
        className={status === "fallback" ? "sculpture-hidden" : ""}
      />
      {status === "ready" ? (
        <div className="scene-controls">
          {[-1, 1].map((direction) => (
            <button
              key={direction}
              type="button"
              aria-label={
                direction < 0
                  ? t("Girar la escultura a la izquierda")
                  : t("Girar la escultura a la derecha")
              }
              onClick={() => engine.current.turn(direction)}
            >
              <ArrowRight size={15} aria-hidden="true" />
            </button>
          ))}
        </div>
      ) : (
        <div className="sculpture-fallback" aria-hidden="true">
          <span>
            <Asterisk />
          </span>
          <small>
            {status === "loading"
              ? t("DANDO FORMA A LA IDEA")
              : t("DISEÑO · CÓDIGO · MOVIMIENTO")}
          </small>
        </div>
      )}
    </div>
  );
}
