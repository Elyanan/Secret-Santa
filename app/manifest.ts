import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Secret Santa, Yeneta Academy",
    short_name: "Secret Santa",
    description: "Christmas gifts for the Yeneta Academy community.",
    start_url: "/",
    display: "standalone",
    background_color: "#FDF8EE",
    theme_color: "#A5121F",
    icons: [
      { src: "/brand/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/brand/icon-512.png", sizes: "512x512", type: "image/png" },
      { src: "/brand/icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
