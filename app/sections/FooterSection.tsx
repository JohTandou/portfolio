import Image from "next/image";
import { TravelLink } from "../components/TravelLink";

/* Pied de page : le nom du début, posé sur le toit mouillé. La scène le
   reflète dans l'eau, et chaque geste y laisse une onde. Sans elle, un
   reflet dessiné en CSS prend le relais. */

const LINKS = [
  { label: "Email", href: "mailto:johtandou@gmail.com" },
  { label: "LinkedIn", href: "https://www.linkedin.com/in/johtandou/" },
  { label: "GitHub", href: "https://github.com/JohTandou" },
];

export function FooterSection() {
  return (
    <footer id="footer" className="footer">
      {/* Sur téléphone, le toit passe ici : le cadre du trajet n'est qu'un bandeau */}
      <div className="footer__plate" aria-hidden="true">
        <Image src="/backgrounds/contact.jpg" alt="" fill sizes="(max-width: 899px) 260vw, 1px" quality={75} loading="lazy" />
      </div>
      <div className="footer__name">
        <p data-sign-name="">JOH TANDOU</p>
        <p className="footer__mirror" aria-hidden="true">JOH TANDOU</p>
      </div>
      <div className="footer__row">
        <ul className="footer__links">
          {LINKS.map(({ label, href }) => (
            <li key={label}>
              <a className="footer__link" href={href} {...(href.startsWith("http") && { target: "_blank", rel: "noopener noreferrer" })}><span className="link">{label}</span></a>
            </li>
          ))}
        </ul>
        <p className="footer__credit">© 2026. Conçu et développé par Joh Tandou.</p>
        <TravelLink to="hero" className="footer__link footer__back"><span className="link">Remonter sous la pluie</span></TravelLink>
      </div>
    </footer>
  );
}
