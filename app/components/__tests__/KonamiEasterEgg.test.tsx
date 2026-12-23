import { act } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { render } from "../../lib/testing/render";
import { KonamiEasterEgg } from "../KonamiEasterEgg";

const CODE = ["ArrowUp", "ArrowUp", "ArrowDown", "ArrowDown", "ArrowLeft", "ArrowRight", "ArrowLeft", "ArrowRight", "b", "a"];
const type = (keys: string[]) => act(() => {
  keys.forEach((key) => window.dispatchEvent(new KeyboardEvent("keydown", { key })));
});
const setStillness = (matches: boolean) => {
  window.matchMedia = vi.fn().mockReturnValue({ matches }) as unknown as typeof window.matchMedia;
};

describe("Code Konami", () => {
  const { matchMedia } = window;
  const { showModal, close } = HTMLDialogElement.prototype;

  beforeEach(() => {
    setStillness(false);
    /* jsdom ne sait pas encore ouvrir un <dialog> */
    HTMLDialogElement.prototype.showModal = function open() { this.open = true; };
    HTMLDialogElement.prototype.close = function shut() {
      this.open = false;
      this.dispatchEvent(new Event("close"));
    };
  });
  afterEach(() => {
    window.matchMedia = matchMedia;
    Object.assign(HTMLDialogElement.prototype, { showModal, close });
  });

  it("ne réagit pas à une séquence incomplète ou fausse", () => {
    const host = render(<KonamiEasterEgg />);
    type(CODE.slice(0, 9));
    type(["c"]);
    expect(host.innerHTML).toBe("");
  });

  it("passe la ville en négatif, ouvre le terminal, puis se referme", () => {
    const host = render(<KonamiEasterEgg />);
    type(["ArrowUp", ...CODE]);
    const breach = host.querySelector(".breach")!;
    expect(breach.getAttribute("aria-hidden")).toBe("true");
    /* Sans AnimationEvent, comme dans jsdom, React écoute le nom préfixé */
    const ending = "AnimationEvent" in window ? "animationend" : "webkitAnimationEnd";
    act(() => { breach.dispatchEvent(new Event(ending, { bubbles: true })); });
    const dialog = host.querySelector("dialog")!;
    expect(dialog.open).toBe(true);
    expect(dialog.textContent).toContain("Bienvenue dans le terminal caché.");
    act(() => host.querySelector("button")!.click());
    expect(host.innerHTML).toBe("");
  });

  it("en mouvement réduit, ouvre le terminal sans le négatif", () => {
    setStillness(true);
    const host = render(<KonamiEasterEgg />);
    type(CODE);
    expect(host.querySelector(".breach")).toBeNull();
    expect(host.querySelector("dialog")!.open).toBe(true);
  });
});
