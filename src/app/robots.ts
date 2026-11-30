import type { MetadataRoute } from "next";
export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", allow: "/", disallow: ["/admin", "/cuenta", "/avisos", "/api/"] },
    sitemap: "https://mecabox-lab.vercel.app/sitemap.xml",
  };
}
