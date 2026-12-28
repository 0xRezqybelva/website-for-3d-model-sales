import Link from "next/link";
import { formatPrice, type Product } from "@/lib/products";

export default function ProductCard({ product }: { product: Product & { image_id: string | null } }) {
  return (
    <li className="product">
      {product.image_id ? <img className="thumb" src={`/api/media/${product.image_id}`} alt="" /> : <div className="thumb" />}
      <div className="product-body">
        <Link href={`/products/${product.slug}`}>{product.title}</Link>
        <strong>{formatPrice(product.price_cents)}</strong>
      </div>
    </li>
  );
}
