import type { Metadata } from "next";
import "./globals.css";
export const metadata: Metadata = { title: "Ripple — Your personal web intelligence", description: "Follow what matters. Ripple finds the sources, tracks changes and explains what matters to you." };
export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) { return <html lang="en"><body>{children}</body></html>; }