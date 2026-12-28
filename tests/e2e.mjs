// Purchase-to-download against a running server with mock payments: `npm start`, then `npm run test:e2e`.
import assert from "node:assert/strict";
import { cubeGlb } from "./cube.mjs";

const base = new URL(process.env.APP_URL).origin;
let cookie = "";
const req = (path, { origin = base, admin = false, as, headers = {}, ...init } = {}) =>
  fetch(new URL(path, base), { redirect: "manual", ...init, headers: { origin, ...(admin && { cookie }), ...(as && { cookie: as }), ...headers } });
const form = (o) => new URLSearchParams(o);
const location = (res) => res.headers.get("location");
let step = 0;
const ok = (message) => console.log(`ok ${++step} - ${message}`);

let res = await req("/api/admin/products", { method: "POST", body: form({ title: "x", price: "5" }) });
assert.equal(res.status, 401);
res = await req("/admin");
assert.match(location(res), /\/admin\/login/);
// "no-referrer" would make real browsers post forms with "Origin: null", which this script cannot reproduce
assert.equal(res.headers.get("referrer-policy"), "same-origin");
ok("admin pages and actions need a login");

res = await req("/api/admin/login", { method: "POST", body: form({ password: "wrong-password" }) });
assert.match(location(res), /error=wrong/);
res = await req("/api/admin/login", { method: "POST", body: form({ password: process.env.ADMIN_PASSWORD }) });
cookie = res.headers.get("set-cookie").split(";")[0];
assert.match(res.headers.get("set-cookie"), /HttpOnly/i);
ok("login");

const create = async (title) => {
  const r = await req("/api/admin/products", { admin: true, method: "POST", body: form({ title, price: "12.50", published: "on" }) });
  assert.equal(r.status, 303);
  return location(r).split("/").pop();
};
const title = `E2E cube ${Date.now()}`;
const id = await create(title);
res = await req("/api/admin/products", { admin: true, origin: "https://evil.example", method: "POST", body: form({ title: "x", price: "5" }) });
assert.equal(res.status, 403);
ok("create product; cross-origin request refused");

for (const path of ["/", "/products"]) assert.ok(!(await (await req(path)).text()).includes(title), path);
ok("a product without buyer files is not on sale");

const json = (method, body) => ({ admin: true, method, headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
async function upload(productId, kind, filename, content) {
  const endpoint = `/api/admin/products/${productId}/uploads`;
  let r = await req(endpoint, json("POST", { kind, filename }));
  if (!r.ok) return r;
  const { key, url } = await r.json();
  r = await req(url, { method: "PUT", body: content });
  assert.ok(r.ok, `PUT ${r.status}`);
  return req(endpoint, json("PUT", { key, filename }));
}
const original = Buffer.from(`full quality model ${Date.now()}`);
const png = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==", "base64");
assert.equal((await upload(id, "download", "cube.blend", original)).status, 204);
assert.equal((await upload(id, "preview", "cube.glb", cubeGlb())).status, 204);
assert.equal((await upload(id, "image", "cube.png", png)).status, 204);
assert.equal((await upload(id, "preview", "cube.blend", original)).status, 400);
assert.equal((await upload(id, "preview", "fake.glb", original)).status, 400);
ok("uploads; wrong file types refused");

const adminPage = await (await req(`/admin/products/${id}`, { admin: true })).text();
const slug = adminPage.match(/href="\/products\/([^"]+)"/)[1];
const page = await (await req(`/products/${slug}`)).text();
const publicIds = [...page.matchAll(/\/api\/media\/([0-9a-f-]{36})/g)].map((m) => m[1]);
assert.ok(publicIds.length);
const fileIds = [...adminPage.matchAll(/\/api\/admin\/files\/([0-9a-f-]{36})\/delete/g)].map((m) => m[1]);
const privateId = fileIds.find((f) => !publicIds.includes(f));
assert.equal((await req(`/api/media/${privateId}`, { admin: true })).status, 404);
assert.ok(!page.includes(privateId));
ok("public page shows the preview and never exposes the original");
assert.ok((await (await req("/products")).text()).includes(`href="/products/${slug}"`));
ok("a product with buyer files is in the catalogue");

res = await req("/api/checkout", { method: "POST", body: form({ productId: id }) });
assert.equal(location(res), `${base}/login?${form({ next: `/products/${slug}` })}`);
ok("a logged-out visitor cannot buy");

const password = "correct-horse-battery";
const email = `buyer-${Date.now()}@example.test`;
const auth = (action, fields, options = {}) => req(`/api/auth/${action}`, { method: "POST", body: form(fields), ...options });
const sessionOf = (r) => r.headers.get("set-cookie").split(";")[0];

res = await auth("signup", { email, password: "short", next: "/account" });
assert.equal(location(res), `${base}/signup?error=weak&next=%2Faccount`);
res = await auth("signup", { email: "not-an-email", password });
assert.match(location(res), /error=invalid/);
res = await auth("signup", { email, password }, { origin: "https://evil.example" });
assert.equal(res.status, 403);
res = await auth("signup", { email: email.toUpperCase(), password, next: `/products/${slug}` });
assert.equal(location(res), `${base}/products/${slug}`);
assert.match(res.headers.get("set-cookie"), /HttpOnly/i);
assert.match(res.headers.get("set-cookie"), /SameSite=lax/i);
let buyer = sessionOf(res);
res = await auth("signup", { email, password });
assert.match(location(res), /error=exists/);
ok("signup; weak, invalid, duplicate and cross-origin refused");

res = await auth("logout", {}, { as: buyer });
assert.equal(res.status, 303);
assert.match((await req("/account", { as: buyer })).headers.get("location") ?? "", /\/login/);
res = await auth("login", { email, password: "wrong-password" });
assert.match(location(res), /error=invalid/);
for (const next of ["https://evil.example/", "//evil.example", "/\\evil.example", "/.//evil.example"]) {
  res = await auth("login", { email, password, next });
  assert.equal(new URL(location(res)).origin, base, next);
}
buyer = sessionOf(res);
ok("logout ends the session; login never redirects off the site");

res = await auth("signup", { email: `other-${email}`, password });
const other = sessionOf(res);

res = await req("/api/checkout", { as: buyer, method: "POST", body: form({ productId: id }) });
const order = new URL(location(res)).searchParams.get("order");
const download = `/api/downloads/${order}/${privateId}`;
const mine = { as: buyer };
assert.equal((await req(download, mine)).status, 402);
ok("no download before payment");

const paid = JSON.stringify({ type: "order.paid", data: { metadata: { order_id: order } } });
res = await req("/api/webhooks/mock", {
  method: "POST", body: paid,
  headers: { "webhook-id": "forged", "webhook-timestamp": String(Math.floor(Date.now() / 1000)), "webhook-signature": "v1,Zm9yZ2Vk" },
});
assert.equal(res.status, 403);
assert.equal((await req(download, mine)).status, 402);
ok("forged payment webhook refused");

assert.equal((await req("/api/mock-checkout", { as: other, method: "POST", body: form({ order }) })).status, 404);
res = await req("/api/mock-checkout", { as: buyer, method: "POST", body: form({ order }) });
assert.equal(res.status, 303);
assert.match(await (await req(location(res), mine)).text(), /cube\.blend/);
assert.ok((await (await req("/account", mine)).text()).includes(`/orders/${order}`));
ok("signed webhook marks the order paid");

assert.equal((await req(download, { as: other })).status, 404);
assert.match(location(await req(download)), /\/login\?next=/);
const theirs = await (await req(`/orders/${order}`, { as: other })).text();
assert.ok(!theirs.includes("cube.blend"));
assert.ok(!(await (await req(`/orders/${order}`)).text()).includes("cube.blend"));
assert.ok(!(await (await req("/account", { as: other })).text()).includes(order));
ok("another account or a logged-out visitor is refused");

res = await req(download, mine);
assert.equal(res.status, 303);
const signed = location(res);
assert.deepEqual(Buffer.from(await (await req(signed)).arrayBuffer()), original);
const tampered = new URL(signed);
tampered.searchParams.set("exp", String(Date.now() + 9e9));
assert.equal((await req(tampered)).status, 403);
ok("buyer downloads the exact file; tampered links refused");

const limit = Number(process.env.DOWNLOAD_LIMIT) || 5;
for (let i = 1; i < limit; i++) assert.equal((await req(download, mine)).status, 303);
assert.equal((await req(download, mine)).status, 429);
ok(`download limit of ${limit}`);

res = await req(`/api/admin/products/${id}`, { admin: true, method: "POST", body: form({ title, price: "20", published: "on" }) });
assert.equal(res.status, 303);
assert.match(await (await req(`/products/${slug}`)).text(), /US\$20\.00/);
ok("edit product");

await req(`/api/admin/products/${id}/delete`, { admin: true, method: "POST" });
assert.equal((await req(`/products/${slug}`)).status, 404);
assert.match(await (await req(`/orders/${order}`, mine)).text(), /cube\.blend/);
ok("deleting a sold product hides it but keeps the buyer's access");

const unsold = await create(`${title} unsold`);
await req(`/api/admin/products/${unsold}/delete`, { admin: true, method: "POST" });
assert.equal((await req(`/admin/products/${unsold}`, { admin: true })).status, 404);
ok("delete an unsold product");
const guessed = `guess-${email}`;
for (let i = 0; i < 10; i++) assert.match(location(await auth("login", { email: guessed, password })), /error=invalid/);
assert.match(location(await auth("login", { email: guessed, password })), /error=rate/);
ok("repeated wrong passwords are rate limited");
console.log("All passed.");
