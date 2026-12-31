import type { Metadata } from "next";
import "./globals.css";
import { AppProviders } from "@/components/providers";

export const metadata: Metadata = {
  title: "School Connect — Tidy school register for rural schools",
  description:
    "Two-way parent, teacher, student, and principal communication with homework, marks, and display-only fee records.",
  manifest: "/manifest.json",
  openGraph: {
    title: "School Connect",
    description: "Calm, reliable school register for rural schools in India.",
    type: "website",
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className="min-h-screen bg-ground text-ink antialiased">
        <AppProviders>{children}</AppProviders>
      </body>
    </html>
  );
}
