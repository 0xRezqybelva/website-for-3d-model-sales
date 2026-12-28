import Link from "next/link";
import { requireAdminPage } from "@/lib/auth";
import ProductForm from "@/components/ProductForm";

export default async function NewProduct() {
  await requireAdminPage();
  return (
    <div className="stack narrow">
      <Link className="back" href="/admin">← Products</Link>
      <h1>New product</h1>
      <ProductForm action="/api/admin/products" />
    </div>
  );
}
