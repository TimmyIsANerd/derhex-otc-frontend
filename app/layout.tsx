import type React from "react"
import type { Metadata } from "next"
import { Space_Grotesk } from "next/font/google"
import Script from "next/script"
import { Toaster } from "sonner" // Import Toaster
import "./globals.css"



const spaceGrotesk = Space_Grotesk({
  subsets: ["latin"],
  variable: "--font-space-grotesk",
})


export const metadata: Metadata = {
  title: "Derhex OTC - Crypto Trading Platform",
  description: "Secure over-the-counter cryptocurrency trading platform",
    generator: 'v0.dev'
}

import ConditionalHeader from "@/components/conditional-header";
import Footer from "@/components/footer";
import WalletProvider from "@/components/providers/wallet-provider";

export const dynamic = 'force-dynamic';

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en" className="dark">
      <body className={`${spaceGrotesk.variable} antialiased flex flex-col min-h-screen`}>
        <WalletProvider>
          <ConditionalHeader />
          <main className="flex-grow">{children}</main>
          <Footer />
        </WalletProvider>
        <Toaster position="bottom-right" theme="dark" />
        <Script id="disable-reown-analytics" strategy="beforeInteractive">
          {`
            window.REOWN_DISABLE_ANALYTICS = true;
            window.__REOWN_DISABLE__ = true;
          `}
        </Script>
      </body>
    </html>
  )
}