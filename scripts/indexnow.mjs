// Tells Bing (and other IndexNow search engines) about pages that changed, after a production build.
// Runs on Vercel only (VERCEL_ENV=production). It sends the sitemap URLs whose <lastmod> is within the
// last 3 days, so each new or updated page is announced without re-sending the whole site every deploy.
// It never fails the build: any error is logged and ignored.
// The key file public/c1a6dff93c606b563d23e22c4e4ad67f.txt proves to IndexNow that this site sent the request.
import { readFileSync } from "node:fs";

const KEY = "c1a6dff93c606b563d23e22c4e4ad67f";
const HOST = "lashtryon.com";
const DAYS = 3;

async function main() {
  if (process.env.VERCEL_ENV !== "production") {
    console.log("IndexNow: not a production build, skipped");
    return;
  }
  const xml = readFileSync(new URL("../dist/sitemap.xml", import.meta.url), "utf8");
  const since = Date.now() - DAYS * 24 * 60 * 60 * 1000;
  const urls = [...xml.matchAll(/<url><loc>([^<]+)<\/loc><lastmod>([^<]+)<\/lastmod>/g)]
    .filter(([, , lastmod]) => Date.parse(lastmod) >= since)
    .map(([, loc]) => loc);
  if (!urls.length) {
    console.log("IndexNow: no recently changed pages");
    return;
  }
  const res = await fetch("https://api.indexnow.org/indexnow", {
    method: "POST",
    headers: { "Content-Type": "application/json; charset=utf-8" },
    body: JSON.stringify({ host: HOST, key: KEY, keyLocation: `https://${HOST}/${KEY}.txt`, urlList: urls }),
    signal: AbortSignal.timeout(15000),
  });
  console.log(`IndexNow: sent ${urls.length} URL(s), status ${res.status}`);
}

main().catch((err) => console.log("IndexNow: skipped,", err.message));
