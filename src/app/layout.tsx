import type { Metadata } from "next";
import { Analytics } from "@vercel/analytics/next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Solar Ledger — Solar Monitoring & Tenant Billing",
  description:
    "Prototype platform for solar monitoring, sub-metering and postpaid tenant billing across a multi-unit property.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        {children}
        <Analytics />
      </body>
    </html>
  );
}
