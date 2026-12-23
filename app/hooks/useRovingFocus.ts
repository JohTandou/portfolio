"use client";

import { useEffect, type RefObject } from "react";

/* Un groupe de commandes ne prend qu'un arrêt de tabulation : on y entre avec
   Tab, on y circule avec les flèches, on en sort avec Tab. Sans cela, la
   batterie et le tableau d'outils ajoutent plus de quarante arrêts avant le
   formulaire. Sans script, chaque bouton reste accessible un par un. */

export function useRovingFocus(groupRef: RefObject<HTMLElement | null>) {
  useEffect(() => {
    const group = groupRef.current;
    if (!group) return;
    const buttons = [...group.querySelectorAll<HTMLButtonElement>("button")];
    const enter = buttons.find((button) => button.getAttribute("aria-pressed") === "true") ?? buttons[0];
    const setStop = (stop: HTMLElement) => buttons.forEach((button) => { button.tabIndex = button === stop ? 0 : -1; });
    setStop(enter);
    group.dataset.roving = "";

    const handleFocus = (event: FocusEvent) => setStop(event.target as HTMLElement);
    const handleKey = (event: KeyboardEvent) => {
      const index = buttons.indexOf(event.target as HTMLButtonElement);
      if (index < 0 || event.ctrlKey || event.metaKey || event.altKey) return;
      /* Lu à la demande : le nombre de colonnes change avec l'écran */
      const columns = buttons.filter(({ offsetTop, offsetParent }) => offsetTop === buttons[0].offsetTop && offsetParent === buttons[0].offsetParent).length;
      const row = columns < buttons.length ? Math.max(columns, 1) : 1;
      const targets: Record<string, number> = {
        ArrowRight: index + 1, ArrowLeft: index - 1, ArrowDown: index + row, ArrowUp: index - row, Home: 0, End: buttons.length - 1,
      };
      if (!(event.key in targets)) return;
      event.preventDefault();
      buttons[targets[event.key]]?.focus();
    };
    group.addEventListener("focusin", handleFocus);
    group.addEventListener("keydown", handleKey);
    return () => {
      group.removeEventListener("focusin", handleFocus);
      group.removeEventListener("keydown", handleKey);
      buttons.forEach((button) => button.removeAttribute("tabindex"));
      delete group.dataset.roving;
    };
  }, [groupRef]);
}
