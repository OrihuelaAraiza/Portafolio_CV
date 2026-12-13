import { useLanguage } from "@/hooks/useLanguage";
import { useEffect, useRef, useState } from "react";
import { useAppearance } from "@/hooks/useAppearance";

const roles = [
  "iOS Developer @ e-tribe",
  "Frontend Developer & UI/UX",
  "CTO @ ROMI",
  "Unity · C# · Creative Development",
];

export default function TypewriterRole() {
  const { t } = useLanguage();
  const { motionDisabled } = useAppearance();
  const role = useRef(0);
  const [text, setText] = useState(roles[0]);

  useEffect(() => {
    let timer;
    function hold() {
      setText(roles[role.current]);
      if (!motionDisabled) timer = setTimeout(() => type(false), 2100);
    }

    // Medir el tiempo de la palabra evita acumular retrasos por cada letra
    // cuando el navegador está preparando los primeros fotogramas 3D.
    function type(writing) {
      const start = performance.now();
      const interval = writing ? 62 : 30;
      const word = roles[role.current];
      function step() {
        const elapsed = performance.now() - start;
        const count = Math.floor(elapsed / interval) + 1;
        if (count < word.length) {
          setText(word.slice(0, writing ? count : -count));
          timer = setTimeout(step, count * interval - elapsed);
        } else if (writing) {
          hold();
        } else {
          setText("");
          role.current = (role.current + 1) % roles.length;
          timer = setTimeout(() => type(true), 350);
        }
      }
      step();
    }

    hold();
    return () => clearTimeout(timer);
  }, [motionDisabled]);
  // Keep the animation quiet for assistive technology; the complete roles stay available.
  return (
    <div className="typewriter-role">
      <span className="sr-only">
        {t(
          "CTO en ROMI. iOS Developer en e-tribe para Grupo Salinas. Frontend, UI/UX y desarrollo creativo.",
        )}
      </span>
      <span className="editor-prompt" aria-hidden="true">
        &gt;
      </span>
      <span className="typewriter-text" aria-hidden="true">
        {text}
        <span className="typing-caret" />
      </span>
    </div>
  );
}
