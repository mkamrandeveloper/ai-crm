import type { Metadata } from "next";
import "./globals.css";
import { Providers } from "@/components/Providers";

export const metadata: Metadata = {
  title: "LeadFlow AI — AI-Powered CRM",
  description: "AI-Powered Lead Generation & CRM Automation platform",
  icons: {
    icon: "data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 28 28'><path d='M14 2C14 2 7 6 4 12C2 16 3 21 7 24C10 26 14 27 14 27C14 27 18 26 21 24C25 21 26 16 24 12C21 6 14 2 14 2Z' fill='%236366f1'/><path d='M14 6L9 11L12 14L9 17L14 22L19 17L16 14L19 11L14 6Z' fill='white'/></svg>",
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Syne:wght@400;500;600;700;800&family=DM+Sans:ital,opsz,wght@0,9..40,300;0,9..40,400;0,9..40,500;0,9..40,600;1,9..40,400&display=swap"
          rel="stylesheet"
        />
      </head>
      <body style={{ margin: 0, background: "#050714" }}>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
