import type { Metadata } from "next";
import "bootstrap/dist/css/bootstrap.min.css";
import SiteHeader from "@/components/SiteHeader";
import ToastHost from "@/components/ToastHost";
import "./globals.css";

export const metadata: Metadata = {
  title: "Biomes",
  description: "Browser version of the Biomes board game",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en">
      <body>
        <SiteHeader />
        <div className="h-page">{children}</div>
        <ToastHost />
      </body>
    </html>
  );
}
