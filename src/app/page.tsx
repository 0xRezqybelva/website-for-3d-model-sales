import Link from "next/link";
import ProductCard from "@/components/ProductCard";
import { env } from "@/lib/env";
import { catalogue } from "@/lib/products";
import { getCurrentUser } from "@/lib/user-auth";

export const dynamic = "force-dynamic";

export default async function Home() {
  const [products, user] = await Promise.all([catalogue(), getCurrentUser()]);
  const steps = [
    user ? { title: "You're signed in", text: "Your purchases are kept in your account." }
      : { title: "Create an account", text: "Sign up with your email and a password." },
    { title: "Pay for a model", text: "Choose a model and check out. Prices are in US dollars." },
    { title: "Download the files", text: `Get them from your account. Each file can be downloaded ${env.downloadLimit} times.` },
  ];
  return (
    <div className="landing">
      <section className="hero" aria-labelledby="hero-title">
        <h1 id="hero-title">3D models, ready to download</h1>
        <p>Digital 3D model files in formats such as BLEND, FBX and OBJ. Each model page lists what is included.</p>
        <div className="actions">
          <Link className="button" href="/products">Browse models</Link>
          {!user && <Link className="button outline" href="/signup">Create account</Link>}
        </div>
      </section>

      <section className="stack" aria-labelledby="featured-title">
        <div className="row">
          <h2 id="featured-title">Featured models</h2>
          {products.length > 0 && <Link className="text-link" href="/products">View all models</Link>}
        </div>
        {products.length ? (
          <ul className="grid">
            {products.slice(0, 6).map((p) => <ProductCard key={p.id} product={p} />)}
          </ul>
        ) : (
          <p className="empty">No models on sale yet. Check back soon.</p>
        )}
      </section>

      <section className="stack" aria-labelledby="how-title">
        <h2 id="how-title">How buying works</h2>
        <ol className="steps">
          {steps.map((step) => (
            <li key={step.title} className="card">
              <h3>{step.title}</h3>
              <p className="muted">{step.text}</p>
            </li>
          ))}
        </ol>
      </section>
    </div>
  );
}
