import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Soda Whiskey",
    short_name: "SodaWhiskey",
    description:
      "3D personalized beverage and mixing intelligence for whisky, rum, wine, and zero-proof serves.",
    start_url: "/",
    display: "standalone",
    background_color: "#090807",
    theme_color: "#090807",
  };
}
