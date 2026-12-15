#!/usr/bin/env node
// Deploys the realm to the Onyx testnet with your Adena wallet, from a page on this computer.
// Usage: node scripts/deploy.mjs, then open http://localhost:4180 in the browser that has Adena.
// The wallet signs; this script never sees a key or seed phrase.
import { createServer } from "node:http";
import { existsSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const src = join(root, "gno/r/opentask");
const envFile = join(root, "web/.env.local");
const PORT = Number(process.env.PORT ?? 4180);
const NET = { chainId: "onyx-1", rpcUrl: process.env.RPC ?? "https://rpc.onyx.testnets.gno.land:443", chainName: "Gno Onyx testnet", gnoweb: "https://onyx.testnets.gno.land" };

// Tests stay out of the deployed package. The chain wants files in name order.
const files = readdirSync(src)
  .filter((f) => f === "gnomod.toml" || (f.endsWith(".gno") && !f.endsWith("_test.gno")))
  .sort()
  .map((name) => ({ name, body: readFileSync(join(src, name), "utf8") }));

const page = `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Deploy OpenTask</title>
<style>
body{margin:0;min-height:100vh;background:#f9b83c;color:#221400;font:18px/1.45 "Host Grotesk",system-ui,sans-serif}
main{max-width:760px;margin:auto;padding:9vh 24px}h1{font-size:clamp(3rem,10vw,6.5rem);line-height:.9;letter-spacing:-.055em;font-weight:500;margin:0 0 .4em}
button{font:inherit;font-weight:500;background:#221400;color:#fff;border:0;border-radius:8px;padding:14px 22px;cursor:pointer}button:disabled{opacity:.55}
#out{margin-top:28px;border-top:2px solid;padding-top:18px;white-space:pre-line;overflow-wrap:anywhere}a{color:inherit}
</style><main><h1>Deploy OpenTask</h1>
<p>This puts the contract on ${NET.chainName} under your wallet address. It uses free test GNOT: get some at <a href="https://faucet.gno.land" target="_blank" rel="noopener">faucet.gno.land</a> first.</p>
<p>Adena will ask you to connect, then to approve one transaction.</p>
<button id="go">Connect and deploy</button><div id="out" role="status" hidden></div></main>
<script type="module">
const NET=${JSON.stringify(NET)}, files=${JSON.stringify(files).replace(/</g, "\\u003c")};
const go=document.querySelector("#go"), out=document.querySelector("#out");
const say=t=>{out.hidden=false;out.textContent=t};
const query=async(path,data)=>{const r=await fetch(NET.rpcUrl,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({jsonrpc:"2.0",id:1,method:"abci_query",params:{path,data:btoa(data)}})});return (await r.json()).result.response.ResponseBase};
const save=async path=>{const r=await fetch("/done",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({path})});if(!r.ok)throw new Error("Deployed, but the path could not be saved. It is "+path)};
go.onclick=async()=>{
  const w=window.adena;
  if(!w){say("Adena isn't in this browser. Install it from adena.app, then reload this page.");return}
  go.disabled=true;
  try{
    say("Waiting for Adena…");
    await w.AddEstablish("OpenTask deploy");
    let a=await w.GetAccount();
    if(a.data?.chainId!==NET.chainId){
      if((await w.SwitchNetwork(NET.chainId)).code!==0){await w.AddNetwork({chainId:NET.chainId,rpcUrl:NET.rpcUrl,chainName:NET.chainName});await w.SwitchNetwork(NET.chainId)}
      a=await w.GetAccount();
    }
    if(a.code!==0||!a.data?.address)throw new Error(a.message||"Could not read your Adena account.");
    if(a.data.chainId!==NET.chainId)throw new Error("Switch Adena to "+NET.chainName+" and try again.");
    const path="gno.land/r/"+a.data.address+"/opentask";
    const there=await query("vm/qfile",path);
    if(there.Error){
      const pkg=files.map(f=>f.name==="gnomod.toml"?{...f,body:f.body.replace(/^module = .*$/m,'module = "'+path+'"')}:f);
      say("Approve the transaction in Adena.\\nDeploying to "+path);
      const r=await w.DoContract({messages:[{type:"/vm.m_addpkg",value:{creator:a.data.address,deposit:"",package:{name:"opentask",path,files:pkg}}}],networkInfo:{chainId:NET.chainId,rpcUrl:NET.rpcUrl}});
      if(r.code!==0)throw new Error(r.data?.deliverTx?.ResponseBase?.Log||r.message||"Adena did not send the transaction.");
    }
    await save(path);
    say("Done. The contract is live at "+path+"\\nThe path is saved in web/.env.local.\\n");
    const l=document.createElement("a");l.href=NET.gnoweb+path.replace("gno.land","");l.textContent="See it on Gno.land";l.target="_blank";out.append(l);
    go.textContent="Deployed";
  }catch(e){say(e.message);go.disabled=false}
};
</script></html>`;

createServer((req, res) => {
  // Only this page may talk to the server: no other site, no DNS rebinding.
  const origin = `http://localhost:${PORT}`;
  if (req.headers.host !== `localhost:${PORT}`) return res.writeHead(403).end();
  if (req.method === "GET" && req.url === "/") return res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" }).end(page);
  if (req.method === "POST" && req.url === "/done" && req.headers.origin === origin) {
    let body = "";
    req.on("data", (d) => { if ((body += d).length > 1000) req.destroy(); });
    req.on("end", () => {
      let path;
      try { path = JSON.parse(body).path; } catch {}
      if (!/^gno\.land\/r\/g1[a-z0-9]{38}\/opentask$/.test(path ?? "")) return res.writeHead(400).end();
      const env = (existsSync(envFile) ? readFileSync(envFile, "utf8") : "").replace(/^NEXT_PUBLIC_REALM_PATH=.*\n?/m, "").trimEnd();
      writeFileSync(envFile, `${env}\n\nNEXT_PUBLIC_REALM_PATH=${path}\n`.trimStart());
      console.log(`Deployed: ${path}\nSaved to web/.env.local. Set NEXT_PUBLIC_REALM_PATH to the same value on Vercel.`);
      res.writeHead(204).end();
    });
    return;
  }
  res.writeHead(404).end();
}).listen(PORT, "127.0.0.1", () => console.log(`Open http://localhost:${PORT} in the browser that has Adena.`));
