import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Love is a small thing",
    short_name: "Small Thing",
    description: "Ghi nhớ và nâng niu những điều nhỏ bé về nhau.",
    start_url: "/",
    display: "standalone",
    orientation: "portrait",
    background_color: "#FAF6F0",
    theme_color: "#FAF6F0",
    lang: "vi",
    icons: [
      {
        src: "/icon.svg",
        sizes: "any",
        type: "image/svg+xml",
        purpose: "any",
      },
      {
        src: "/icon.svg",
        sizes: "any",
        type: "image/svg+xml",
        purpose: "maskable",
      },
    ],
  };
}
