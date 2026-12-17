import { PRINCIPAL_PROFILE, SITE_URL } from "./siteConfig";

export function buildSchemaGraph(siteUrl: string = SITE_URL) {
  const base = siteUrl.replace(/\/+$/, "");
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Person",
        "@id": `${base}/#person`,
        name: PRINCIPAL_PROFILE.name,
        alternateName: PRINCIPAL_PROFILE.formalName,
        jobTitle: PRINCIPAL_PROFILE.role,
        email: `mailto:${PRINCIPAL_PROFILE.email}`,
        url: base,
        image: `${base}/images/founder-portrait.webp`,
        sameAs: [
          PRINCIPAL_PROFILE.linkedin,
          PRINCIPAL_PROFILE.github,
          PRINCIPAL_PROFILE.cupelxUrl,
          PRINCIPAL_PROFILE.mansoubLiveUrl,
        ],
        worksFor: [
          {
            "@type": "Organization",
            name: "CupelX",
            url: PRINCIPAL_PROFILE.cupelxUrl,
          },
          {
            "@type": "Organization",
            name: PRINCIPAL_PROFILE.colophonEn,
            alternateName: PRINCIPAL_PROFILE.colophonAr,
          },
        ],
      },
      {
        "@type": "WebSite",
        "@id": `${base}/#website`,
        url: base,
        name: `${PRINCIPAL_PROFILE.name} | Applied AI & Deterministic Systems`,
        author: { "@id": `${base}/#person` },
      },
      {
        "@type": "SoftwareApplication",
        name: "CupelX",
        applicationCategory: "BusinessApplication",
        operatingSystem: "Web",
        url: PRINCIPAL_PROFILE.cupelxUrl,
        creator: { "@id": `${base}/#person` },
      },
      {
        "@type": "SoftwareApplication",
        name: "Mansoub (DEC-03)",
        applicationCategory: "FinanceApplication",
        operatingSystem: "Web",
        url: PRINCIPAL_PROFILE.mansoubLiveUrl,
        creator: { "@id": `${base}/#person` },
      },
      {
        "@type": "SoftwareApplication",
        name: "AmirFlow",
        applicationCategory: "UtilitiesApplication",
        operatingSystem: "Windows 11",
        creator: { "@id": `${base}/#person` },
      },
    ],
  };
}
