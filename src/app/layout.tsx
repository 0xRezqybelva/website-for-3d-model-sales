import Link from "next/link";
import NavLink from "@/components/NavLink";
import { getCurrentUser } from "@/lib/user-auth";
import "./globals.css";

export const metadata = { title: "3D Model Store", description: "Downloadable 3D models" };

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const user = await getCurrentUser();
  return (
    <html lang="en">
      <body>
        <a className="skip" href="#content">Skip to content</a>
        <header className="site-header">
          <nav aria-label="Main">
            <Link className="brand" href="/">3D Model Store</Link>
            <ul className="nav-links">
              <li><NavLink href="/products">Models</NavLink></li>
              {user ? (
                <>
                  <li><NavLink href="/account">Account</NavLink></li>
                  <li><form action="/api/auth/logout" method="post"><button className="nav-item">Log out</button></form></li>
                </>
              ) : (
                <li><NavLink href="/login">Log in</NavLink></li>
              )}
            </ul>
          </nav>
        </header>
        <main id="content" tabIndex={-1}>{children}</main>
        <footer className="site-footer">
          <div>
            <p className="footer-name">3D Model Store</p>
            <p>Digital 3D model files, ready to download.</p>
            <p className="footer-legal">
              <span>© {new Date().getFullYear()} 3D Model Store</span>
              <Link href="/admin">Admin</Link>
            </p>
          </div>
        </footer>
      </body>
    </html>
  );
}
