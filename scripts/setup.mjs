import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { randomBytes } from "node:crypto";

if (existsSync(".env.local")) {
  console.log(".env.local already exists, left unchanged.");
} else {
  const env = readFileSync(".env.example", "utf8")
    .replace(/^APP_SECRET=.*$/m, `APP_SECRET=${randomBytes(32).toString("base64url")}`)
    .replace(/^ADMIN_PASSWORD=.*$/m, `ADMIN_PASSWORD=${randomBytes(15).toString("base64url")}`)
    // Next reads inline comments correctly, Node's --env-file (tests) on Node 20 does not
    .replace(/[ \t]+#.*$/gm, "");
  writeFileSync(".env.local", env);
  console.log("Created .env.local. Your admin password is in ADMIN_PASSWORD there.");
}
