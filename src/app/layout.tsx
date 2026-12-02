import type { Metadata, Viewport } from "next";
import { Be_Vietnam_Pro, Lora } from "next/font/google";
import { MobileShell } from "@/components/layout/mobile-shell";
import "./globals.css";

const beVietnamPro = Be_Vietnam_Pro({
  subsets: ["latin", "vietnamese"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-be-vietnam",
  display: "swap",
});

const lora = Lora({
  subsets: ["latin", "vietnamese"],
  weight: ["500", "600", "700"],
  variable: "--font-lora",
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
  themeColor: "#FAF6F0",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="vi"
      data-theme="rosewater"
      className={`${beVietnamPro.variable} ${lora.variable}`}
    >
      <body className="font-sans antialiased">
        <MobileShell>{children}</MobileShell>
      </body>
    </html>
  );
}
