"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";

export default function NavLink({ href, children }: { href: string; children: React.ReactNode }) {
  const pathname = usePathname();
  // "page" for the page itself, "true" for pages under it, such as one model under Models.
  const current = pathname === href ? "page" : pathname.startsWith(`${href}/`) ? "true" : undefined;
  return <Link className="nav-item" href={href} aria-current={current}>{children}</Link>;
}
