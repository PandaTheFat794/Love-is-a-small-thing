import type { Metadata, Viewport } from "next";
import { Be_Vietnam_Pro, JetBrains_Mono, Literata } from "next/font/google";
import { AppShell } from "@/components/layout/app-shell";
import { SpaceProvider } from "@/components/providers/space-provider";
import "./globals.css";

const beVietnamPro = Be_Vietnam_Pro({
  subsets: ["latin", "vietnamese"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-be-vietnam",
  display: "swap",
});

const literata = Literata({
  subsets: ["latin", "vietnamese"],
  weight: ["500", "600", "700"],
  style: ["normal", "italic"],
  variable: "--font-literata",
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin", "vietnamese"],
  weight: ["500", "600"],
  variable: "--font-jetbrains-mono",
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "Love is a small thing",
    template: "%s · Love is a small thing",
  },
  description: "Ghi nhớ và nâng niu những điều nhỏ bé về nhau.",
  applicationName: "Love is a small thing",
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "Small Thing",
  },
  icons: {
    icon: "/icon.svg",
    apple: "/icon.svg",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  viewportFit: "cover",
  themeColor: "#FAFAFA",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="vi"
      data-theme="celadon"
      className={`${beVietnamPro.variable} ${literata.variable} ${jetbrainsMono.variable}`}
    >
      <body className="font-sans antialiased">
        <SpaceProvider>
          <AppShell>{children}</AppShell>
        </SpaceProvider>
      </body>
    </html>
  );
}
