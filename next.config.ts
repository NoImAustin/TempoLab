import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  serverExternalPackages: ["better-sqlite3"],
  webpack: (config) => {
    // node_modules is a Windows junction to another drive. Next builds entry
    // specifiers with "./" + path.relative(), which becomes "./D:/..." across
    // drives and cannot be resolved. Strip the "./" so they stay absolute.
    const originalEntry = config.entry;
    if (originalEntry) {
      config.entry = async () => {
        const entries =
          typeof originalEntry === "function" ? await originalEntry() : originalEntry;
        const normalize = (value: unknown) =>
          typeof value === "string" && /^\.\/[A-Za-z]:[\\/]/.test(value) ? value.slice(2) : value;
        for (const key of Object.keys(entries)) {
          const value = entries[key];
          entries[key] = Array.isArray(value) ? value.map(normalize) : normalize(value);
        }
        return entries;
      };
    }
    return config;
  },
  experimental: {
    serverActions: {
      bodySizeLimit: "10mb",
    },
  },
};

export default nextConfig;
