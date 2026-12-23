import { describe, it, expect, vi, beforeAll } from "vitest";

/* ============================================================
   Tests SEO & Routage — Vérifie les métadonnées, le sitemap,
   le robots.txt, la navigation et les headers HTTP.
   ============================================================ */

/* ---- Mocks pour next/font/google (appelés au top-level du layout) ---- */
vi.mock("next/font/google", () => ({
  Rajdhani: () => ({ variable: "--font-rajdhani" }),
  JetBrains_Mono: () => ({ variable: "--font-jetbrains-mono" }),
  VT323: () => ({ variable: "--font-vt323" }),
}));

/* ---- Mock pour next/font/local (Satoshi, servie par le site) ---- */
vi.mock("next/font/local", () => ({ default: () => ({ variable: "--font-satoshi" }) }));

/* ---- Mock pour next/image (utilisé dans Navigation) ---- */
vi.mock("next/image", () => ({
  default: (props: Record<string, unknown>) => null,
}));

/* ------------------------------------------------------------------ */
/* 1. Métadonnées du root layout (/)                                   */
/* ------------------------------------------------------------------ */
describe("Root layout metadata (/)", () => {
  /* Le premier chargement compile tout le layout : à froid, il dépasse le délai
     d'un test, alors qu'il ne mesure rien */
  beforeAll(async () => { await import("../layout"); }, 30_000);

  it("should have the correct public title", async () => {
    const { metadata } = await import("../layout");
    const title = metadata.title as { default: string; template: string };
    expect(title.default).toBe("Joh Tandou — Software Engineer Java & Full-Stack");
  });

  it("la description tient dans un résultat de recherche et décrit la même page partout", async () => {
    const { metadata } = await import("../layout");
    const description = metadata.description ?? "";
    expect(description).toContain("Joh Tandou");
    expect(description.length).toBeGreaterThanOrEqual(50);
    expect(description.length).toBeLessThanOrEqual(160);
    expect(metadata.openGraph?.description).toBe(description);
    expect(metadata.twitter?.description).toBe(description);
  });

  it("should NOT contain Genève/Suisse references in description", async () => {
    const { metadata } = await import("../layout");
    expect(metadata.description).not.toMatch(/genève/i);
    expect(metadata.description).not.toMatch(/suisse/i);
  });

  it("should NOT contain Spring Boot in keywords", async () => {
    const { metadata } = await import("../layout");
    const keywords = metadata.keywords as string[];
    const joined = keywords.join(" ").toLowerCase();
    expect(joined).not.toContain("spring");
    expect(joined).not.toContain("spring boot");
  });

  it("should NOT contain JPA, Hibernate or microservices in keywords", async () => {
    const { metadata } = await import("../layout");
    const keywords = metadata.keywords as string[];
    const joined = keywords.join(" ").toLowerCase();
    expect(joined).not.toContain("jpa");
    expect(joined).not.toContain("hibernate");
    expect(joined).not.toContain("microservices");
  });

  it("should NOT contain Genève in OpenGraph description", async () => {
    const { metadata } = await import("../layout");
    expect(metadata.openGraph?.description).not.toMatch(/genève/i);
  });

  it("should NOT contain Genève in Twitter description", async () => {
    const { metadata } = await import("../layout");
    expect(metadata.twitter?.description).not.toMatch(/genève/i);
  });

  it("should set robots to index and follow", async () => {
    const { metadata } = await import("../layout");
    expect(metadata.robots).toEqual({
      index: true,
      follow: true,
      googleBot: { index: true, follow: true },
    });
  });

  it("should have canonical pointing to root", async () => {
    const { metadata } = await import("../layout");
    expect(metadata.alternates?.canonical).toBe(
      "https://jtandou.dev"
    );
  });

  it("should have correct author and creator", async () => {
    const { metadata } = await import("../layout");
    expect(metadata.authors).toEqual([
      { name: "Joh Tandou", url: "https://jtandou.dev" },
    ]);
    expect(metadata.creator).toBe("Joh Tandou");
  });

  it("should define OG images with URL /backgrounds/hero.jpg, width 1200 and height 630", async () => {
    const { metadata } = await import("../layout");
    expect(metadata.openGraph?.images).toBeDefined();
    const images = metadata.openGraph!.images;
    expect(Array.isArray(images)).toBe(true);
    const first = images![0] as Record<string, unknown>;
    expect(first.url).toBe("/backgrounds/hero.jpg");
    expect(first.width).toBe(1200);
    expect(first.height).toBe(630);
  });

  it("should define Twitter images with URL /backgrounds/hero.jpg", async () => {
    const { metadata } = await import("../layout");
    expect(metadata.twitter?.images).toBeDefined();
    const images = metadata.twitter!.images;
    expect(Array.isArray(images)).toBe(true);
    const first = images![0] as Record<string, unknown>;
    expect(first.url).toBe("/backgrounds/hero.jpg");
  });
});

/* ------------------------------------------------------------------ */
/* 3. Sitemap — pas de /1                                             */
/* ------------------------------------------------------------------ */
describe("Sitemap", () => {
  it("should NOT contain /1", async () => {
    const { default: sitemap } = await import("../sitemap");
    const entries = sitemap();
    const urls = entries.map((e: { url: string }) => e.url);
    expect(urls).not.toContain("https://jtandou.dev/1");
  });

  it("should contain the root URL", async () => {
    const { default: sitemap } = await import("../sitemap");
    const entries = sitemap();
    const urls = entries.map((e: { url: string }) => e.url);
    expect(urls).toContain("https://jtandou.dev");
  });

  it("should have exactly one entry", async () => {
    const { default: sitemap } = await import("../sitemap");
    const entries = sitemap();
    expect(entries).toHaveLength(1);
  });
});

/* ------------------------------------------------------------------ */
/* 4. Robots.txt — allow / uniquement, aucune règle disallow          */
/* ------------------------------------------------------------------ */
describe("Robots.txt", () => {
  it("should NOT disallow /1", async () => {
    const { default: robots } = await import("../robots");
    const result = robots();
    const rules = Array.isArray(result.rules) ? result.rules : [result.rules];
    const disallowRule = rules.find(
      (r: { disallow?: string }) => r.disallow === "/1"
    );
    expect(disallowRule).toBeUndefined();
  });

  it("should allow /", async () => {
    const { default: robots } = await import("../robots");
    const result = robots();
    const rules = Array.isArray(result.rules) ? result.rules : [result.rules];
    const allowRule = rules.find(
      (r: { allow?: string }) => r.allow === "/"
    );
    expect(allowRule).toBeDefined();
  });

  it("should include sitemap URL", async () => {
    const { default: robots } = await import("../robots");
    const result = robots();
    expect(result.sitemap).toBe(
      "https://jtandou.dev/sitemap.xml"
    );
  });
});

/* ------------------------------------------------------------------ */
/* 5. Navigation — pas de lien vers /1                                */
/* ------------------------------------------------------------------ */
describe("Navigation — no /1 link", () => {
  it("should only contain internal anchor targets, never /1", async () => {
    /* On lit le fichier source pour vérifier qu'aucun href="/1" n'existe.
       Le composant est "use client" et difficile à monter en jsdom,
       mais on peut vérifier le contenu statique du fichier source. */
    const fs = await import("fs");
    const path = await import("path");
    const filePath = path.resolve(__dirname, "../components/Navigation.tsx");
    const source = fs.readFileSync(filePath, "utf-8");

    /* Aucune occurrence de href ou to pointant vers /1 */
    expect(source).not.toMatch(/href=["']\/1["']/);
    expect(source).not.toMatch(/href=["']\/1\//);
    expect(source).not.toMatch(/to=["']\/1["']/);
    /* Vérifie aussi qu'aucun link ne référence /1 dans les ancres */
    expect(source).not.toMatch(/target.*["']\/1/);
  });

  it("should contain only internal anchor targets", async () => {
    /* La navigation tire tous ses liens de PLACES, sous la forme `#${id}` */
    const { PLACES } = await import("../lib/places");
    const ids = PLACES.map(({ id }) => id);
    expect(ids).toEqual(expect.arrayContaining(["identity", "experience", "tech-arsenal", "missions", "contact"]));
    ids.forEach((id) => expect(id).toMatch(/^[a-z-]+$/));
  });
});

/* ------------------------------------------------------------------ */
/* 6. next.config.ts — Redirection permanente /1 → /                  */
/* ------------------------------------------------------------------ */
describe("next.config.ts — Redirection permanente /1 → /", () => {
  it("should redirect /1 to / permanently", async () => {
    const { default: nextConfig } = await import("../../next.config");
    const result = await nextConfig.redirects();
    const redirectEntry = result.find(
      (entry: { source: string }) => entry.source === "/1"
    );
    expect(redirectEntry).toBeDefined();
    expect(redirectEntry).toMatchObject({
      source: "/1",
      destination: "/",
      permanent: true,
    });
  });

  it("should redirect /1/:path* to / permanently", async () => {
    const { default: nextConfig } = await import("../../next.config");
    const result = await nextConfig.redirects();
    const redirectEntry = result.find(
      (entry: { source: string }) => entry.source === "/1/:path*"
    );
    expect(redirectEntry).toBeDefined();
    expect(redirectEntry).toMatchObject({
      source: "/1/:path*",
      destination: "/",
      permanent: true,
    });
  });

  it("should NOT define a header entry for /1/:path*", async () => {
    const { default: nextConfig } = await import("../../next.config");
    const result = await nextConfig.headers();
    const legacyEntry = result.find(
      (entry: { source: string }) => entry.source === "/1/:path*"
    );
    expect(legacyEntry).toBeUndefined();
  });
});

/* ------------------------------------------------------------------ */
/* 8. Vérification croisée : pas de fuite Genève dans /               */
/* ------------------------------------------------------------------ */
describe("Cross-check: no Geneva leak on public route", () => {
  it("root layout metadata.description must not mention Genève or Suisse", async () => {
    const { metadata } = await import("../layout");
    const text = JSON.stringify(metadata).toLowerCase();
    expect(text).not.toContain("genève");
    expect(text).not.toContain("suisse");
  });

  it("root layout JSON-LD must not contain Spring Boot or JPA", async () => {
    /* On lit le fichier source pour vérifier le JSON-LD */
    const fs = await import("fs");
    const path = await import("path");
    const filePath = path.resolve(__dirname, "../layout.tsx");
    const source = fs.readFileSync(filePath, "utf-8");

    expect(source).not.toMatch(/Spring Boot/i);
    expect(source).not.toMatch(/JPA/);
    expect(source).not.toMatch(/Hibernate/);
    expect(source).not.toMatch(/microservices/i);
  });

  it("root layout JSON-LD must be built from app/lib/seo.ts (buildSeoGraph)", async () => {
    const fs = await import("fs");
    const path = await import("path");
    const filePath = path.resolve(__dirname, "../layout.tsx");
    const source = fs.readFileSync(filePath, "utf-8");

    /* Vérifie que buildSeoGraph est bien importé et utilisé */
    expect(source).toContain("buildSeoGraph(");
    expect(source).toMatch(/import \{[^}]*\bbuildSeoGraph\b[^}]*\} from "\.\/lib\/seo"/);
  });

  it("root layout JSON-LD must NOT contain hardcoded address or alumniOf", async () => {
    const fs = await import("fs");
    const path = await import("path");
    const filePath = path.resolve(__dirname, "../layout.tsx");
    const source = fs.readFileSync(filePath, "utf-8");

    /* L'ancien JSON-LD hardcodé contenait address, alumniOf et knowsAbout.
       Avec buildSeoGraph, ces champs ne doivent plus apparaître. */
    expect(source).not.toMatch(/"address"\s*:/);
    expect(source).not.toMatch(/"alumniOf"/);
    expect(source).not.toMatch(/"knowsAbout"/);
  });
});

/* ------------------------------------------------------------------ */
/* 9. JSON-LD structure — vérification fonctionnelle                   */
/* ------------------------------------------------------------------ */
describe("JSON-LD structure validation", () => {
  it("buildSeoGraph should produce valid Person + WebSite graph", async () => {
    const { buildSeoGraph } = await import("../lib/seo");
    const graph = buildSeoGraph(
      "Portfolio de Joh Tandou — développeur full-stack."
    );

    expect(graph["@graph"]).toHaveLength(2);
    expect(graph["@graph"][0]["@type"]).toBe("Person");
    expect(graph["@graph"][1]["@type"]).toBe("WebSite");
  });

  it("JSON-LD Person must contain LinkedIn and GitHub sameAs", async () => {
    const { buildSeoGraph } = await import("../lib/seo");
    const graph = buildSeoGraph("Portfolio de Joh Tandou.");

    const person = graph["@graph"][0];
    expect(person.sameAs).toContain(
      "https://www.linkedin.com/in/johtandou/"
    );
    expect(person.sameAs).toContain("https://github.com/JohTandou");
    expect(person.sameAs).toHaveLength(2);
  });

  it("JSON-LD Person must contain English, French, Spanish languages", async () => {
    const { buildSeoGraph } = await import("../lib/seo");
    const graph = buildSeoGraph("Portfolio de Joh Tandou.");

    const person = graph["@graph"][0];
    expect(person.knowsLanguage).toEqual(
      expect.arrayContaining(["English", "French", "Spanish"])
    );
  });

  it("JSON-LD Person must contain email johtandou@gmail.com", async () => {
    const { buildSeoGraph } = await import("../lib/seo");
    const graph = buildSeoGraph("Portfolio de Joh Tandou.");

    const person = graph["@graph"][0];
    expect(person.email).toBe("johtandou@gmail.com");
  });

  it("JSON-LD Person must NOT contain Spring, JPA, Hibernate or microservices", async () => {
    const { buildSeoGraph } = await import("../lib/seo");
    const graph = buildSeoGraph("Portfolio de Joh Tandou.");
    const json = JSON.stringify(graph).toLowerCase();

    expect(json).not.toContain("spring");
    expect(json).not.toContain("jpa");
    expect(json).not.toContain("hibernate");
    expect(json).not.toContain("microservices");
  });

  it("JSON-LD Person must NOT contain address, alumniOf or knowsAbout", async () => {
    const { buildSeoGraph } = await import("../lib/seo");
    const graph = buildSeoGraph("Portfolio de Joh Tandou.");

    const person = graph["@graph"][0] as Record<string, unknown>;
    expect(person).not.toHaveProperty("address");
    expect(person).not.toHaveProperty("alumniOf");
    expect(person).not.toHaveProperty("knowsAbout");
  });

  it("JSON-LD WebSite must have inLanguage fr and author referencing Person @id", async () => {
    const { buildSeoGraph } = await import("../lib/seo");
    const graph = buildSeoGraph("Portfolio de Joh Tandou.");

    const website = graph["@graph"][1];
    expect(website.inLanguage).toBe("fr");
    expect(website.author["@id"]).toBe("https://jtandou.dev/#person");
    expect(website.author).not.toHaveProperty("@type");
    expect(website.author).not.toHaveProperty("name");
  });

  it("JSON-LD must expose @id for Person and WebSite with entity consistency", async () => {
    const { buildSeoGraph } = await import("../lib/seo");
    const graph = buildSeoGraph("Portfolio de Joh Tandou.");

    const person = graph["@graph"][0];
    const website = graph["@graph"][1];
    expect(person["@id"]).toBe("https://jtandou.dev/#person");
    expect(website["@id"]).toBe("https://jtandou.dev/#website");
    expect(website.author["@id"]).toBe(person["@id"]);
  });
});

