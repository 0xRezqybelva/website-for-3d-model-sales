# website-for-3d-model-sales

A store for selling your own 3D models as digital downloads.

- Public catalogue and product pages with an interactive 3D preview
- One admin (you) who adds, edits and deletes products
- Buyer accounts (email and password): login is required to buy, and purchases are listed at `/account`
- Original files stay private; buyers get 60-second signed links after a verified payment
- Payments through [Polar](https://polar.sh) (merchant of record: it handles buyers' sales tax)

## Run it locally

Needs Node 20.9 or newer. No accounts needed.

```
npm install
npm run setup     # creates .env.local with random secrets
npm run dev       # http://localhost:3000
```

The admin password is `ADMIN_PASSWORD` in `.env.local`. Data is kept in `./.data`.
Checkout uses a built-in **mock** payment page that only works on localhost.

Open the site at exactly the address in `APP_URL`, or forms are refused.

## Selling a model

1. In **Admin**, create a product.
2. Upload the buyer files: `.blend`, `.fbx`, `.obj`, `.mtl` or `.zip` (zip your textures).
3. Upload a preview: a **low-poly or reduced-texture `.glb`**, max 20 MB.
   In Blender: File > Export > glTF 2.0, format glTF Binary.
4. Add images, tick **Published**, save.

## What the protection does and does not do

- Originals are never sent to the browser before payment.
- **The preview can be saved by anyone who visits.** That is true of every web 3D viewer, so only upload a preview you could afford to lose.
- A buyer can share the files after downloading them. Each file can be downloaded `DOWNLOAD_LIMIT` times per order, which limits link sharing only.
- Only the account that placed an order can open it or download its files.
- **No email verification or password reset yet:** both need an email service. A buyer who forgets their password cannot get back in.
- Login and signup limits are kept in memory, so they apply per server process. Use a shared store if you run several instances (Vercel does).
- Orders made before buyer accounts existed have no owner and can no longer be opened.

## Test

With the server running (`npm run build`, then `npm start`):

```
npm run test:e2e
```

It creates test products in whatever database the server uses, so run it against local data only.

## Going live

Fill these in `.env.local` / your host's environment (all listed in `.env.example`).

1. **Database (Supabase):** create a project, put its transaction pooler connection string in `DATABASE_URL`. Tables are created on first use.
2. **Files (Cloudflare R2):** create a **private** bucket and an API token, set `STORAGE_DRIVER=s3` and the `S3_*` values.
   Add a CORS rule on the bucket allowing `PUT` from your site's address, or admin uploads will fail.
3. **Payments (Polar):** start in [the sandbox](https://sandbox.polar.sh).
   - Create one one-time product (its price is replaced per sale) and set `POLAR_PRODUCT_ID`.
   - Create an access token with `checkouts:write` and set `POLAR_ACCESS_TOKEN`.
   - Add a webhook to `https://<your-site>/api/webhooks/polar` for `order.paid` and `order.refunded`; set `POLAR_WEBHOOK_SECRET`.
   - Set `PAYMENTS_PROVIDER=polar`. Switch `POLAR_SERVER=production` only after a sandbox purchase works.
4. Set `APP_URL` to your https address and use new values for `APP_SECRET` and `ADMIN_PASSWORD`.

**Not tested yet:** Supabase, R2 and Polar have no accounts behind them so far. Only the local database, local storage and mock payments have been run.
