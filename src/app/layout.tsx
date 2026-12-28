import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "CertChain - Blockchain Certificate Verification",
  description:
    "CertChain issues academic certificates as mined blockchain blocks with QR codes, so anyone can verify a degree in seconds. Information Security Lab project, Lahore Garrison University.",
  icons: { icon: "/icon.svg" },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="min-h-full">{children}</body>
    </html>
  );
}
