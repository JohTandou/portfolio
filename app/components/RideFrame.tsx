import Image from "next/image";
import type { ReactNode } from "react";
import type { RideShot } from "../engine/ride";

/** Le cadre collant d'un trajet : ses images bout à bout, puis la place du
 *  canvas. Chaque image reste une vraie image ; la scène WebGL la recouvre. */
export function RideFrame({ shots, children }: { shots: readonly RideShot[]; children?: ReactNode }) {
  return (
    <div className="voyage__frame" aria-hidden="true">
      {shots.map(({ src }) => (
        <div key={src} className="voyage__plate" data-plate="">
          <Image src={src} alt="" fill sizes="(max-width: 899px) 150vw, max(100vw, 178vh)" quality={75} />
        </div>
      ))}
      <div className="voyage__slot" data-voyage-slot="" />
      {children}
      <div className="voyage__veil" />
    </div>
  );
}
