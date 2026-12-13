import { useEffect, useRef, useState } from "react";
import { useAppearance } from "@/hooks/useAppearance";

// Mantener la escena al cambiar de idioma, capítulo o tema. El import puede
// terminar después de cualquiera de esos cambios, o después del desmontaje.
export function useScene(load, { progress, chapter } = {}) {
  const canvas = useRef(null);
  const engine = useRef(null);
  const { theme, motionDisabled: reduced } = useAppearance();
  const latest = useRef(null);
  const [status, setStatus] = useState("loading");

  useEffect(() => {
    latest.current = { theme, reduced, progress, chapter };
    engine.current?.update(latest.current);
  }, [theme, reduced, progress, chapter]);

  useEffect(() => {
    const target = canvas.current;
    let cancelled = false;
    let idle;
    const start = async () => {
      try {
        const { default: create } = await load();
        if (cancelled) return;
        engine.current = create(target, latest.current, setStatus);
      } catch {
        if (!cancelled) setStatus("fallback");
      }
    };
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        observer.disconnect();
        idle = window.requestIdleCallback
          ? window.requestIdleCallback(start, { timeout: 700 })
          : setTimeout(start, 100);
      },
      { rootMargin: "220px" },
    );
    observer.observe(target);
    return () => {
      cancelled = true;
      observer.disconnect();
      if (window.cancelIdleCallback) window.cancelIdleCallback(idle);
      else clearTimeout(idle);
      engine.current?.dispose();
      engine.current = null;
    };
  }, [load]);

  return { canvas, status, engine };
}
