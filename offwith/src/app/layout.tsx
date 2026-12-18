import type { Metadata, Viewport } from "next";
import Script from "next/script";
import Header from "@/components/Header";
import "./globals.css";

export const metadata: Metadata = {
  title: "OFFWITH | 오프위드",
  description: "사주로 미리 알아보는 우리의 덕질 궁합",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="ko">
      <body className="min-h-dvh bg-[#FAFAFA] text-[#320C35] antialiased">
        <Script
          src="https://kit.fontawesome.com/e82a283dc7.js"
          crossOrigin="anonymous"
          strategy="afterInteractive"
        />
        <Header />
        <main className="mx-auto w-full max-w-[430px] px-5 pb-10">
          {children}
        </main>
      </body>
    </html>
  );
}