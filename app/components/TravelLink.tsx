"use client";

import type { AnchorHTMLAttributes, MouseEvent } from "react";
import { travelTo } from "../engine/clock";

interface TravelLinkProps extends AnchorHTMLAttributes<HTMLAnchorElement> {
  /** Ancre de la section visée. */
  to: string;
  onTravel?: () => void;
}

/** Vrai lien vers une section : il marche sans JavaScript, s'ouvre dans un
 *  onglet, et conduit la caméra quand le script est là. */
export function TravelLink({ to, onTravel, onClick, children, ...rest }: TravelLinkProps) {
  function handleClick(event: MouseEvent<HTMLAnchorElement>) {
    onClick?.(event);
    if (event.defaultPrevented || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    if (!document.getElementById(to)) {
      /* Page 404 : les lieux sont sur l'accueil */
      onTravel?.();
      window.location.assign(to === "hero" ? "/" : `/#${to}`);
      return;
    }
    onTravel?.();
    /* replaceState : le bouton retour quitte le site au lieu de remonter la page */
    history.replaceState(null, "", to === "hero" ? location.pathname : `#${to}`);
    travelTo(to);
  }

  return (
    <a {...rest} href={`#${to}`} onClick={handleClick}>
      {children}
    </a>
  );
}
