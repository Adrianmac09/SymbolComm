import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "SymbolComm",
    short_name: "SymbolComm",
    description: "A symbol board for communication and learning. Progress stays on this device.",
    start_url: "/dashboard",
    display: "standalone",
    background_color: "#F3F7FB",
    theme_color: "#145C8A",
    lang: "en",
    icons: [
      { src: "/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
