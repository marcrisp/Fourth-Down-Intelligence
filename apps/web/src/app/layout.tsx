import type { Metadata } from "next";
import { Archivo, Geist, Geist_Mono } from "next/font/google";
import { Suspense } from "react";
import { SiteHeader } from "@/components/SiteHeader";
import { FreshnessBar } from "@/components/FreshnessBar";
import { fontVariables } from "@/fonts";
import "./globals.css";

const archivo = Archivo({ subsets: ["latin"], variable: "--font-archivo", axes: ["wdth"] });
const geist = Geist({ subsets: ["latin"], variable: "--font-geist" });
const geistMono = Geist_Mono({ subsets: ["latin"], variable: "--font-geist-mono" });

export const metadata: Metadata = {
  title: { default: "Fourth Down Intelligence", template: "%s · Fourth Down Intelligence" },
  description: "NFL and college football schedules, teams, players and games, with every figure sourced and timestamped.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={`${archivo.variable} ${geist.variable} ${geistMono.variable} ${fontVariables}`}>
      <body>
        <a className="skip" href="#content">Skip to content</a>
        <SiteHeader />
        <Suspense fallback={<div className="freshness" aria-hidden="true" />}>
          <FreshnessBar />
        </Suspense>
        <div id="content">{children}</div>
        <footer className="site-footer wrap">
          <p>
            Fourth Down Intelligence is a working name. Not affiliated with the NFL, the NCAA, any conference, team or sportsbook. Team names and marks belong to their owners.
            NFL data from <a href="https://github.com/nflverse/nflverse-data">nflverse</a> (CC-BY-4.0). College data provided by{" "}
            <a href="https://collegefootballdata.com">CollegeFootballData.com</a>. See <a href="/status">data sources</a> for terms
            and update times, and <a href="/credits">photo, font and video credits</a>.
          </p>
        </footer>
      </body>
    </html>
  );
}
