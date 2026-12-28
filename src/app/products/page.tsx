import ProductCard from "@/components/ProductCard";
import { catalogue } from "@/lib/products";

export const dynamic = "force-dynamic";
export const metadata = { title: "All models · 3D Model Store" };

export default async function Catalogue() {
  const products = await catalogue();
  return (
    <div className="stack">
      <h1>All models</h1>
      {!products.length && <p className="empty">No models on sale yet.</p>}
      <ul className="grid">
        {products.map((p) => <ProductCard key={p.id} product={p} />)}
      </ul>
    </div>
  );
}
