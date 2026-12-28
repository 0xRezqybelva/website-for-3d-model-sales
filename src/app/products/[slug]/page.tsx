import Link from "next/link";
import { notFound } from "next/navigation";
import ModelPreview from "@/components/ModelPreview";
import { getCurrentUser } from "@/lib/user-auth";
import { formatPrice, listFiles, onSaleBySlug } from "@/lib/products";

export const dynamic = "force-dynamic";

export default async function ProductPage({ params }: { params: Promise<{ slug: string }> }) {
  const product = await onSaleBySlug((await params).slug);
  if (!product) notFound();
  const user = await getCurrentUser();
  const files = await listFiles(product.id);
  const preview = files.find((f) => f.kind === "preview");
  const images = files.filter((f) => f.kind === "image");
  const formats = [...new Set(files.filter((f) => f.kind === "download").map((f) => f.filename.split(".").pop()!.toUpperCase()))];
  return (
    <div className="stack">
      <Link className="back" href="/products">← All models</Link>
      <div className="detail">
        {(preview || images.length > 0) && (
          <div className="gallery">
            {preview && (
              <div className="wide stack">
                <ModelPreview src={`/api/media/${preview.id}`} alt={`3D preview of ${product.title}`} />
                <p className="muted">Reduced-quality preview. The purchased files are full quality.</p>
              </div>
            )}
            {images.map((f, i) => (
              <img key={f.id} className={!preview && i === 0 ? "thumb wide" : "thumb"} src={`/api/media/${f.id}`} alt={product.title} />
            ))}
          </div>
        )}
        <div className="stack">
          <h1>{product.title}</h1>
          <p className="price">{formatPrice(product.price_cents)}</p>
          {user ? (
            <form action="/api/checkout" method="post" className="stack">
              <input type="hidden" name="productId" value={product.id} />
              <button className="block">Buy</button>
            </form>
          ) : (
            <div className="stack">
              <Link className="button block" href={`/login?next=${encodeURIComponent(`/products/${product.slug}`)}`}>Log in to buy</Link>
              <p className="muted">You need an account to buy, so your purchases stay in one place.</p>
            </div>
          )}
          <p className="muted">Includes: {formats.join(", ")}</p>
          {product.description && <p className="description">{product.description}</p>}
        </div>
      </div>
    </div>
  );
}
