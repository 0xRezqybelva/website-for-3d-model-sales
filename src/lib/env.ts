function required(name: string, minLength = 1): string {
  const v = process.env[name]?.trim();
  if (!v || v.length < minLength) {
    throw new Error(`Set ${name} (at least ${minLength} characters) in .env.local. See .env.example.`);
  }
  return v;
}

export const env = {
  get appUrl() { return new URL(process.env.APP_URL || "http://localhost:3000"); },
  get secret() { return required("APP_SECRET", 32); },
  get adminPassword() { return required("ADMIN_PASSWORD", 12); },
  get downloadLimit() { return Number(process.env.DOWNLOAD_LIMIT) || 5; },
  required,
};
