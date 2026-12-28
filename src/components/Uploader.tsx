"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";

export default function Uploader({ productId, kind, accept, label }: { productId: string; kind: string; accept: string; label: string }) {
  const router = useRouter();
  const [status, setStatus] = useState("");

  async function upload(input: HTMLInputElement) {
    const file = input.files?.[0];
    if (!file) return;
    const endpoint = `/api/admin/products/${productId}/uploads`;
    const json = (method: string, body: object) =>
      fetch(endpoint, { method, headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
    const check = async (res: Response) => { if (!res.ok) throw new Error((await res.text()) || `Error ${res.status}`); return res; };
    try {
      setStatus(`Uploading ${file.name}…`);
      const { key, url } = await (await check(await json("POST", { kind, filename: file.name }))).json();
      await check(await fetch(url, { method: "PUT", body: file }));
      await check(await json("PUT", { key, filename: file.name }));
      setStatus("Uploaded.");
      router.refresh();
    } catch (e) {
      setStatus(e instanceof Error ? e.message : "Upload failed.");
    } finally {
      input.value = "";
    }
  }

  return (
    <label>
      {label}
      <input type="file" accept={accept} onChange={(e) => upload(e.currentTarget)} />
      <span role="status">{status}</span>
    </label>
  );
}
