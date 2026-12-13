import { test, expect } from "@playwright/test";

test("la portada 3D respeta la pausa, el idioma y los enlaces de Loop", async ({
  page,
}) => {
  await page.emulateMedia({
    colorScheme: "dark",
    reducedMotion: "no-preference",
  });
  await page.goto("/?lang=en");
  const scene = page.locator(".hero-orbit");
  const canvas = scene.locator("canvas");
  await scene.scrollIntoViewIfNeeded();
  await expect(scene).toHaveAttribute("aria-hidden", "true");
  await expect(scene).toHaveCSS("pointer-events", "none");
  await expect(scene).toHaveAttribute("data-scene-status", "ready", {
    timeout: 15000,
  });
  await expect(canvas).toHaveAttribute("data-motion", "running");
  await page.emulateMedia({ reducedMotion: "reduce" });
  await expect(canvas).toHaveAttribute("data-motion", "paused");
  const phone = page.locator(".native-phone");
  await expect(phone.locator("img")).toHaveAttribute(
    "src",
    /resume-en-dark-normal/,
  );
  await page.emulateMedia({ colorScheme: "light" });
  await expect(phone.locator("img")).toHaveAttribute(
    "src",
    /resume-en-light-normal/,
  );
  await phone.getByRole("link").click();
  await expect(page).toHaveURL(/#ios$/);
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await expect(canvas).toHaveAttribute("data-motion", "paused");
});

test("la portada recupera el lienzo después de perder WebGL", async ({
  page,
}) => {
  await page.goto("/");
  const scene = page.locator(".hero-orbit");
  const canvas = scene.locator("canvas");
  await expect(scene).toHaveAttribute("data-scene-status", "ready", {
    timeout: 15000,
  });
  const extension = await canvas.evaluateHandle((el) =>
    el.getContext("webgl2").getExtension("WEBGL_lose_context"),
  );
  await extension.evaluate((gl) => gl.loseContext());
  await expect(scene).toHaveAttribute("data-scene-status", "fallback");
  await expect(scene.locator(".asterisk")).toBeVisible();
  await extension.evaluate((gl) => gl.restoreContext());
  await expect(scene).toHaveAttribute("data-scene-status", "ready");
  await expect(canvas).toHaveAttribute("data-motion", "paused");
  await expect(scene.locator(".asterisk")).toHaveCount(0);
});

test("el giro manual por teclado redibuja la escultura con el movimiento en pausa", async ({
  page,
}) => {
  // Leer solo los píxeles del nudo, sin el fondo CSS ni el foco del botón.
  await page.addInitScript(() => {
    const getContext = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (type, options) {
      if (type === "webgl2" && this.closest(".sculpture-container"))
        return getContext.call(this, type, {
          ...options,
          preserveDrawingBuffer: true,
        });
      return getContext.call(this, type, options);
    };
  });
  await page.goto("/#enfoque");
  const scene = page.locator(".sculpture-container");
  await scene.scrollIntoViewIfNeeded();
  await expect(scene).toHaveAttribute("data-scene-status", "ready", {
    timeout: 15000,
  });
  const canvas = scene.locator("canvas");
  await expect(canvas).toHaveAttribute("data-motion", "paused");
  const turn = page.getByRole("button", {
    name: "Girar la escultura a la derecha",
  });
  await turn.focus();
  const snapshot = () =>
    canvas.evaluate(async (el) => {
      await new Promise(requestAnimationFrame);
      const sample = document.createElement("canvas");
      sample.width = sample.height = 64;
      sample.getContext("2d").drawImage(el, 0, 0, 64, 64);
      return sample.toDataURL();
    });
  const before = await snapshot();
  await page.keyboard.press("Enter");
  const after = await snapshot();
  expect(after).not.toBe(before);
  await expect(canvas).toHaveAttribute("data-motion", "paused");
  expect(await snapshot()).toBe(after);
  await page
    .getByRole("button", { name: "Girar la escultura a la izquierda" })
    .press("Enter");
  expect(await snapshot()).toBe(before);
});
