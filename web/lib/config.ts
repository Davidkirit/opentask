// Network settings. Everything is public: it ships to the browser.
export const config = {
  rpc: process.env.NEXT_PUBLIC_GNO_RPC ?? "http://127.0.0.1:26657",
  chainId: process.env.NEXT_PUBLIC_CHAIN_ID ?? "dev",
  chainName: process.env.NEXT_PUBLIC_CHAIN_NAME ?? "Gno local dev",
  realm: process.env.NEXT_PUBLIC_REALM_PATH ?? "",
  gnoweb: process.env.NEXT_PUBLIC_GNOWEB ?? "http://127.0.0.1:8888",
  faucet: "https://faucet.gno.land",
};

// Live mode needs a deployed realm. Until its path is set, the site is demo only.
export const liveReady = /^gno\.land\/r\/[a-z0-9_]+(\/[a-z0-9_]+)+$/.test(config.realm);

// gnoweb page for a realm sub-path: "" board, "t/<id>", "p/<id>", "u/<addr>".
export function proofURL(sub = ""): string {
  const path = config.realm.replace(/^gno\.land/, "");
  return `${config.gnoweb}${path}${sub ? `:${sub}` : ""}`;
}
