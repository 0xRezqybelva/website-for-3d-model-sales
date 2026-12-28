import Link from "next/link";
import { requireAdminPage } from "@/lib/auth";
import { allProducts, formatPrice } from "@/lib/products";

export const dynamic = "force-dynamic";

export default async function Admin() {
  await requireAdminPage();
  const products = await allProducts();
  return (
    <div className="stack narrow">
      <div className="row"><h1>Products</h1><Link className="button" href="/admin/products/new">New product</Link></div>
      {!products.length && <p className="empty">No products yet.</p>}
      {products.length > 0 && (
        <ul className="list">
          {products.map((p) => (
            <li key={p.id}>
              <Link className="list-link" href={`/admin/products/${p.id}`}>
                <strong>{p.title}</strong>
                <span className="muted">{formatPrice(p.price_cents)} · {p.published ? "published" : "draft"}</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
      <form action="/api/admin/logout" method="post"><button className="secondary">Log out</button></form>
    </div>
  );
}
