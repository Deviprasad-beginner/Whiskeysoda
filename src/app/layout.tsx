import type { Metadata, Viewport } from "next";
import { Inter, Playfair_Display } from "next/font/google";
import "./globals.css";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
});

const playfair = Playfair_Display({
  variable: "--font-playfair",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
});

export const metadata: Metadata = {
  title: "Soda Whiskey — 3D Beverage & Mixing Intelligence",
  description:
    "Know the drink. Understand the taste. Perfect the experience. Interactive 3D whisky, rum, and wine mixing studio with Classic, Golden Ratio, and Personal Mix intelligence.",
  manifest: "/manifest.webmanifest",
};

export const viewport: Viewport = {
  themeColor: "#090807",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${inter.variable} ${playfair.variable} dark scroll-smooth`}
    >
      <body className="min-h-screen bg-[#090807] font-sans text-[#f5efe6] antialiased selection:bg-amber-500/30 selection:text-amber-100">
        {children}
      </body>
    </html>
  );
}
