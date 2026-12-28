/** @type {import('next').NextConfig} */
export default {
  serverExternalPackages: ["@electric-sql/pglite"],
  poweredByHeader: false,
  async headers() {
    return [{ source: "/:path*", headers: [
      { key: "X-Content-Type-Options", value: "nosniff" },
      { key: "X-Frame-Options", value: "DENY" },
      // Order links carry a token, so never send the URL to other sites.
      // Not "no-referrer": browsers then send "Origin: null" on form posts, which fails our origin check.
      { key: "Referrer-Policy", value: "same-origin" },
    ] }];
  },
};
