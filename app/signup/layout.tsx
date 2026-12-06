import { Suspense, type ReactNode } from "react";
import Link from "next/link";
import { connection } from "next/server";
import { StoreIcon } from "lucide-react";
import "../globals.css";

export const metadata = {
  title: "Create Your Store · Platform SaaS",
  description: "Start your turnkey e-commerce store in 60 seconds with free hosting, subdomains, and automated SSL.",
};

async function CurrentYear() {
  await connection();
  return <>{new Date().getFullYear()}</>;
}

export default function SignupLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body className="min-h-screen flex flex-col bg-background text-foreground">
        {/* Header */}
        <header className="border-b bg-card/60 backdrop-blur sticky top-0 z-50">
          <div className="max-w-5xl mx-auto px-4 h-16 flex items-center justify-between">
            <Link href="/" className="flex items-center gap-2.5 font-bold text-lg tracking-tight">
              <div className="w-8 h-8 rounded-lg bg-primary text-primary-foreground flex items-center justify-center shadow-sm">
                <StoreIcon className="h-5 w-5" />
              </div>
              <span>ShopKit<span className="text-primary font-normal text-xs ml-1 bg-primary/10 px-1.5 py-0.5 rounded">SaaS</span></span>
            </Link>

            <div className="flex items-center gap-4 text-xs">
              <Link href="/about" className="text-muted-foreground hover:text-foreground">
                About Us
              </Link>
              <span className="text-muted-foreground">·</span>
              <Link href="/pricing" className="text-muted-foreground hover:text-foreground">
                Pricing Plans
              </Link>
              <span className="text-muted-foreground">·</span>
              <span className="text-muted-foreground">
                Already have a store?{" "}
                <span className="text-foreground font-medium">Log in via your store URL</span>
              </span>
            </div>
          </div>
        </header>

        {/* Main Content */}
        <main className="flex-1 flex items-center justify-center py-6">
          {children}
        </main>

        {/* Footer */}
        <footer className="border-t py-6 text-center text-xs text-muted-foreground">
          <div className="max-w-5xl mx-auto px-4 flex flex-col sm:flex-row items-center justify-between gap-3">
            <p>
              ©{" "}
              <Suspense fallback={<span>2026</span>}>
                <CurrentYear />
              </Suspense>{" "}
              ShopKit Platform. All rights reserved.
            </p>
            <div className="flex gap-4">
              <Link href="/about" className="hover:underline">About Us</Link>
              <Link href="/pricing" className="hover:underline">Pricing</Link>
              <Link href="/signup" className="hover:underline">Create Store</Link>
            </div>
          </div>
        </footer>
      </body>
    </html>
  );
}
