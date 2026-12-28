import Link from "next/link";
import { notFound } from "next/navigation";
import ModelPreview from "@/components/ModelPreview";
import ProductForm from "@/components/ProductForm";
import Uploader from "@/components/Uploader";
import { requireAdminPage } from "@/lib/auth";
import { getProduct, listFiles, RULES, type Kind } from "@/lib/products";

export const dynamic = "force-dynamic";

const LABELS: Record<Kind, string> = {
  download: "Files the buyer gets (private)",
  preview: "3D preview: low-poly GLB, max 20 MB (public)",
  image: "Images (public)",
};

type Props = { params: Promise<{ id: string }>; searchParams: Promise<{ saved?: string }> };

export default async function EditProduct({ params, searchParams }: Props) {
  await requireAdminPage();
  const product = await getProduct((await params).id);
  if (!product) notFound();
  const files = await listFiles(product.id);
  const preview = files.find((f) => f.kind === "preview");
  const onSale = product.published && files.some((f) => f.kind === "download");
  return (
    <div className="stack narrow">
      <Link className="back" href="/admin">← Products</Link>
      <h1>{product.title}</h1>
      {(await searchParams).saved && <p className="notice" role="status">Saved.</p>}
      <p className="muted">
        {onSale ? <Link href={`/products/${product.slug}`}>On sale: view page</Link>
          : "Not on sale. It needs to be published and have at least one buyer file."}
      </p>
      <ProductForm action={`/api/admin/products/${product.id}`} product={product} />
      {(Object.keys(LABELS) as Kind[]).map((kind) => (
        <section key={kind} className="card">
          <Uploader productId={product.id} kind={kind} label={LABELS[kind]} accept={RULES[kind].extensions.join(",")} />
          {files.filter((f) => f.kind === kind).map((f) => (
            <form key={f.id} className="file" method="post" action={`/api/admin/files/${f.id}/delete`}>
              <span>{f.filename} ({(Number(f.size) / 1024 / 1024).toFixed(2)} MB)</span>
              <button className="danger">Remove</button>
            </form>
          ))}
          {kind === "preview" && preview && <ModelPreview src={`/api/media/${preview.id}`} alt="Preview" />}
        </section>
      ))}
      <details className="card">
        <summary>Delete this product</summary>
        <p>If it has been sold, it is only hidden so buyers keep their downloads. Otherwise it is removed with its files.</p>
        <form method="post" action={`/api/admin/products/${product.id}/delete`}><button className="danger">Delete product</button></form>
      </details>
    </div>
  );
}
