// Network settings. Everything is public: it ships to the browser.
export const config = {
  // "mock" runs on built-in demo data with a demo wallet; "chain" reads the realm over RPC and signs with Adena.
  source: (process.env.NEXT_PUBLIC_DATA_SOURCE ?? "mock") as "mock" | "chain",
  rpc: process.env.NEXT_PUBLIC_GNO_RPC ?? "http://127.0.0.1:26657",
  chainId: process.env.NEXT_PUBLIC_CHAIN_ID ?? "dev",
  chainName: process.env.NEXT_PUBLIC_CHAIN_NAME ?? "Gno local dev",
  realm: process.env.NEXT_PUBLIC_REALM_PATH ?? "gno.land/r/davidkirit/opentask",
  gnoweb: process.env.NEXT_PUBLIC_GNOWEB ?? "http://127.0.0.1:8888",
};

// gnoweb page for a realm sub-path: "" board, "t/<id>", "p/<id>", "u/<addr>".
export function proofURL(sub = ""): string {
  const path = config.realm.replace(/^gno\.land/, "");
  return `${config.gnoweb}${path}${sub ? `:${sub}` : ""}`;
}
