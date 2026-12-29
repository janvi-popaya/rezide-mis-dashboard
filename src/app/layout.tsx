import type { Metadata } from "next";
import { Montserrat } from "next/font/google";
import Image from "next/image";
import { Suspense } from "react";
import { NavLinks } from "@/components/nav-links";
import { SideNav } from "@/components/side-nav";
import "./globals.css";

const montserrat = Montserrat({ variable: "--font-montserrat", subsets: ["latin"] });

export const metadata: Metadata = {
  title: "Rezide MIS",
  description: "Management reports for Rezide firms, managers and agents",
  // The pages show real business data: keep them out of search engines.
  robots: { index: false, follow: false }
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${montserrat.variable} h-full antialiased`}>
      <body className="flex min-h-full font-sans">
        <aside className="sticky top-0 flex h-screen w-60 shrink-0 flex-col border-r border-line bg-page px-4 py-6">
          <div className="flex items-center gap-2.5 border-b border-line px-2 pb-5">
            <Image src="/rezide-logo.png" alt="Rezide" width={104} height={17} priority />
            <span className="rounded-chip bg-ink px-1.5 py-0.5 text-[10px] font-semibold tracking-wider text-white">MIS</span>
          </div>
          <Suspense fallback={<NavLinks pathname={null} />}>
            <SideNav />
          </Suspense>
        </aside>
        <main className="min-w-0 flex-1 px-8 py-8 xl:px-10">
          <div className="mx-auto max-w-[1280px]">{children}</div>
        </main>
      </body>
    </html>
  );
}
