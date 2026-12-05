import type { Metadata, Viewport } from "next";
import { Be_Vietnam_Pro, Bricolage_Grotesque } from "next/font/google";
import { MobileShell } from "@/components/layout/mobile-shell";
import "./globals.css";

const beVietnamPro = Be_Vietnam_Pro({
  subsets: ["latin", "vietnamese"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-be-vietnam",
  display: "swap",
});

const bricolage = Bricolage_Grotesque({
  subsets: ["latin", "vietnamese"],
  weight: ["500", "600", "700", "800"],
  variable: "--font-bricolage",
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
  themeColor: "#FCEFF3",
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
      className={`${beVietnamPro.variable} ${bricolage.variable}`}
    >
      <body className="font-sans antialiased">
        <MobileShell>{children}</MobileShell>
      </body>
    </html>
  );
}
