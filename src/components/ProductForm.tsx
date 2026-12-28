import type { Product } from "@/lib/products";

export default function ProductForm({ action, product }: { action: string; product?: Product }) {
  return (
    <form action={action} method="post" className="card">
      <label>Title<input name="title" required maxLength={120} defaultValue={product?.title} /></label>
      <label>Description<textarea name="description" rows={5} maxLength={5000} defaultValue={product?.description} /></label>
      <label>Price (USD)<input name="price" required inputMode="decimal" pattern="\d{1,5}(\.\d{1,2})?"
        defaultValue={product ? (product.price_cents / 100).toFixed(2) : ""} /></label>
      <label className="check"><input type="checkbox" name="published" defaultChecked={product?.published} /> Published</label>
      <button>{product ? "Save" : "Create"}</button>
    </form>
  );
}
