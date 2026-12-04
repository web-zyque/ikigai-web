import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { QueryProvider } from '@/providers/query-provider';
import { ToastContainer } from '@/components/ui/toast-container';
import { CartInitializer } from '@/components/cart/CartInitializer';
import ScrollToTop from '@/components/ui/ScrollToTop';

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Ikigai Accessories",
  description: "Premium performance and styling accessories for your car.",
};

export default function RootLayout({ 
  children 
}: { 
  children: React.ReactNode 
}) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body suppressHydrationWarning className="min-h-full flex flex-col">
        <QueryProvider>
          <ScrollToTop />
          <CartInitializer />
          {children}
          <ToastContainer />
        </QueryProvider>
      </body>
    </html>
  );
}
