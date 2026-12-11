// Automatic check of the whole backend.
// 1) keep the server running (npm run dev)   2) in another terminal: npm run test:smoke
const http = require("http");
const https = require("https");

const BASE = (process.argv[2] || "http://localhost:5000").replace(/\/$/, "");
const BROWSER_UA =
  "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36";
const BOT_UA = "WhatsApp/2.23.20 A";

let passed = 0;
let failed = 0;
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function api(method, path, body, token) {
  const headers = { "Content-Type": "application/json" };
  if (token) headers.Authorization = `Bearer ${token}`;
  const res = await fetch(BASE + path, {
    method,
    headers,
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  let data = null;
  try {
    data = await res.json();
  } catch (err) {
    // not json
  }
  return { status: res.status, data };
}

// GET that does NOT follow the redirect, so we can see where it points
function rawGet(url, ua = BROWSER_UA) {
  return new Promise((resolve, reject) => {
    const lib = url.startsWith("https") ? https : http;
    lib
      .get(url, { headers: { "User-Agent": ua } }, (res) => {
        res.resume();
        resolve({ status: res.statusCode, location: res.headers.location || "" });
      })
      .on("error", reject);
  });
}

function check(name, ok, detail) {
  if (ok) {
    passed += 1;
    console.log(`  PASS  ${name}`);
  } else {
    failed += 1;
    console.log(`  FAIL  ${name}${detail ? `   -> ${detail}` : ""}`);
  }
}

const section = (title) => console.log(`\n${title}`);
const show = (r) => `status ${r.status} ${JSON.stringify(r.data)}`.slice(0, 160);

async function main() {
  console.log(`Testing backend at ${BASE}`);

  section("1. Server");
  let health;
  try {
    health = await api("GET", "/health");
  } catch (err) {
    console.log("\n  Cannot reach the server. Start it first with: npm run dev");
    process.exit(1);
  }
  check("health check says ok", health.status === 200 && health.data.status === "ok", show(health));

  const stamp = Date.now();
  const emailA = `smoke_a_${stamp}@example.com`;
  const emailB = `smoke_b_${stamp}@example.com`;
  const pass = "smoke1234";

  section("2. Signup");
  let r = await api("POST", "/api/auth/signup", { name: "Smoke A", email: emailA, password: "123" });
  check("password shorter than 6 is rejected", r.status === 400, show(r));
  r = await api("POST", "/api/auth/signup", { name: "Smoke A", email: "not-an-email", password: pass });
  check("invalid email is rejected", r.status === 400, show(r));
  r = await api("POST", "/api/auth/signup", { name: "Smoke A", email: emailA, password: pass });
  check("valid signup works and returns both tokens", r.status === 201 && r.data.accessToken && r.data.refreshToken, show(r));
  check("signup never returns the password", r.data && r.data.user && !("password" in r.data.user), show(r));
  r = await api("POST", "/api/auth/signup", { name: "Smoke A", email: emailA, password: pass });
  check("same email twice is rejected", r.status === 409, show(r));

  section("3. Login and tokens");
  r = await api("POST", "/api/auth/login", { email: emailA, password: "wrongpass" });
  check("wrong password gives the generic message", r.status === 401 && r.data.message === "Invalid email or password", show(r));
  r = await api("POST", "/api/auth/login", { email: "nobody_here@example.com", password: pass });
  check("unknown email gives the same generic message", r.status === 401 && r.data.message === "Invalid email or password", show(r));
  r = await api("POST", "/api/auth/login", { email: emailA.toUpperCase(), password: pass });
  check("login works with BIG LETTER email", r.status === 200 && r.data.accessToken, show(r));
  const tokenA = r.data.accessToken;
  const refreshA = r.data.refreshToken;
  r = await api("GET", "/api/auth/me", undefined, tokenA);
  check("/me returns the logged in user", r.status === 200 && r.data.user.email === emailA, show(r));
  r = await api("GET", "/api/auth/me");
  check("/me without token is blocked", r.status === 401, show(r));
  r = await api("GET", "/api/auth/me", undefined, "garbage.token.value");
  check("/me with a fake token is blocked", r.status === 401, show(r));
  r = await api("POST", "/api/auth/refresh", { refreshToken: refreshA });
  check("refresh token gives a new access token", r.status === 200 && r.data.accessToken, show(r));
  const newAccess = r.data && r.data.accessToken;
  r = await api("GET", "/api/auth/me", undefined, newAccess);
  check("the new access token works", r.status === 200, show(r));
  r = await api("POST", "/api/auth/refresh", { refreshToken: "garbage" });
  check("fake refresh token is rejected", r.status === 401, show(r));

  section("4. Creating QR codes");
  r = await api("GET", "/api/qrs");
  check("QR list needs login", r.status === 401, show(r));
  r = await api("POST", "/api/qrs", { title: "Bad colour", type: "text", content: "x", design: { fgColor: "red" } }, tokenA);
  check("bad colour is rejected", r.status === 400, show(r));
  r = await api(
    "POST",
    "/api/qrs",
    {
      title: "Smoke static",
      type: "text",
      content: "hello smoke",
      design: { fgColor: "#112233", bgColor: "#ffffff", size: 300, errorCorrection: "M", dotStyle: "rounded", cornerStyle: "dot" },
    },
    tokenA
  );
  check("static QR is saved", r.status === 201 && r.data.qr.isDynamic === false, show(r));
  check("static QR holds the content directly", r.data.qr && r.data.qr.qrValue === "hello smoke", show(r));
  check("colour and size are saved", r.data.qr && r.data.qr.design.fgColor === "#112233" && r.data.qr.design.size === 300, show(r));
  check("dot and corner style are saved (Step 12)", r.data.qr && r.data.qr.design.dotStyle === "rounded" && r.data.qr.design.cornerStyle === "dot", show(r));
  const staticId = r.data.qr && r.data.qr.id;

  r = await api("POST", "/api/qrs", { title: "Smoke dynamic", type: "url", content: "https://example.com", isDynamic: true }, tokenA);
  check("dynamic QR is saved with a short code", r.status === 201 && r.data.qr.shortCode && r.data.qr.shortCode.length === 7, show(r));
  const dyn = r.data.qr || {};
  check("dynamic QR holds the short link", typeof dyn.qrValue === "string" && dyn.qrValue.endsWith(`/r/${dyn.shortCode}`), show(r));
  const dynId = dyn.id;
  const code = dyn.shortCode;

  r = await api("POST", "/api/qrs", { title: "x", type: "text", content: "x", isDynamic: true }, tokenA);
  check("only URL QR codes can be dynamic", r.status === 400, show(r));
  r = await api("POST", "/api/qrs", { title: "x", type: "url", content: "notaurl", isDynamic: true }, tokenA);
  check("dynamic QR needs a real http link", r.status === 400, show(r));
  r = await api("POST", "/api/qrs", { title: "x", type: "text", content: "x", expiresAt: new Date(Date.now() + 86400000).toISOString() }, tokenA);
  check("static QR cannot have expiry", r.status === 400, show(r));

  section("5. Dashboard: list, search, filter, favourite, rename");
  r = await api("GET", "/api/qrs", undefined, tokenA);
  check("list shows both QR codes", r.status === 200 && r.data.qrs.length === 2, show(r));
  r = await api("GET", "/api/qrs?search=dynamic", undefined, tokenA);
  check("search finds the right one", r.data.qrs && r.data.qrs.length === 1 && r.data.qrs[0].title === "Smoke dynamic", show(r));
  r = await api("GET", "/api/qrs?type=text", undefined, tokenA);
  check("type filter works", r.data.qrs && r.data.qrs.length === 1 && r.data.qrs[0].type === "text", show(r));
  r = await api("PATCH", `/api/qrs/${staticId}`, { favourite: true }, tokenA);
  check("favourite can be switched on", r.status === 200 && r.data.qr.favourite === true, show(r));
  r = await api("GET", "/api/qrs?favourite=true", undefined, tokenA);
  check("favourite filter works", r.data.qrs && r.data.qrs.length === 1, show(r));
  r = await api("PATCH", `/api/qrs/${staticId}`, { title: "Smoke renamed" }, tokenA);
  check("rename works", r.status === 200 && r.data.qr.title === "Smoke renamed", show(r));
  r = await api("PATCH", `/api/qrs/${staticId}`, { title: "   " }, tokenA);
  check("empty title is rejected", r.status === 400, show(r));

  section("6. Short link and scan counting");
  r = await rawGet(`${BASE}/r/${code}`);
  check("short link redirects to the destination", r.status === 302 && r.location === "https://example.com", `${r.status} ${r.location}`);
  await sleep(700);
  r = await api("GET", `/api/qrs/${dynId}`, undefined, tokenA);
  check("a normal scan is counted (1)", r.data.qr && r.data.qr.scanCount === 1, show(r));
  r = await rawGet(`${BASE}/r/${code}`, BOT_UA);
  check("a bot (like WhatsApp preview) still gets redirected", r.status === 302, `${r.status} ${r.location}`);
  await sleep(700);
  r = await api("GET", `/api/qrs/${dynId}`, undefined, tokenA);
  check("a bot is NOT counted (still 1)", r.data.qr && r.data.qr.scanCount === 1, show(r));
  r = await api("GET", `/api/qrs/${dynId}/analytics`, undefined, tokenA);
  const an = r.data && r.data.analytics;
  check("analytics: total is 1 and 30 days are listed", an && an.totalScans === 1 && an.last30Days.length === 30, show(r));
  check("analytics: device, OS and browser are detected", an && an.devices[0] && an.devices[0].name === "desktop" && an.os[0].name === "macOS" && an.browsers[0].name === "Chrome", show(r));
  r = await rawGet(`${BASE}/r/zzzzzzz`);
  check("unknown short code goes to the not-found page", r.status === 302 && r.location.endsWith("/link/not-found"), `${r.status} ${r.location}`);

  section("7. Expiry");
  r = await api("PATCH", `/api/qrs/${dynId}`, { expiresAt: new Date(Date.now() - 60000).toISOString() }, tokenA);
  check("expiry in the past is rejected", r.status === 400, show(r));
  r = await api("PATCH", `/api/qrs/${dynId}`, { expiresAt: new Date(Date.now() + 3000).toISOString() }, tokenA);
  check("expiry 3 seconds ahead is accepted", r.status === 200 && r.data.qr.expiresAt, show(r));
  r = await rawGet(`${BASE}/r/${code}`);
  check("before the time: link still works", r.status === 302 && r.location === "https://example.com", `${r.status} ${r.location}`);
  console.log("        (waiting 3.5 seconds for the link to expire...)");
  await sleep(3500);
  r = await rawGet(`${BASE}/r/${code}`);
  check("after the time: goes to the expired page", r.status === 302 && r.location.endsWith("/link/expired"), `${r.status} ${r.location}`);
  r = await api("PATCH", `/api/qrs/${dynId}`, { expiresAt: null }, tokenA);
  check("expiry can be removed", r.status === 200 && !r.data.qr.expiresAt, show(r));
  r = await rawGet(`${BASE}/r/${code}`);
  check("after removing expiry the link works again", r.status === 302 && r.location === "https://example.com", `${r.status} ${r.location}`);

  section("8. Password protected link");
  r = await api("PATCH", `/api/qrs/${dynId}`, { password: "ab" }, tokenA);
  check("password shorter than 4 is rejected", r.status === 400, show(r));
  r = await api("PATCH", `/api/qrs/${dynId}`, { password: "abcd1234" }, tokenA);
  check("password can be set", r.status === 200 && r.data.qr.hasPassword === true, show(r));
  check("the password itself is never sent back", r.data.qr && !("passwordHash" in r.data.qr) && !("password" in r.data.qr), show(r));
  r = await rawGet(`${BASE}/r/${code}`);
  check("scan goes to the password page", r.status === 302 && r.location.endsWith(`/link/unlock/${code}`), `${r.status} ${r.location}`);
  r = await api("POST", `/api/public/unlock/${code}`, { password: "wrong" });
  check("wrong password is refused", r.status === 401, show(r));
  r = await api("POST", `/api/public/unlock/${code}`, {});
  check("empty password is refused", r.status === 400, show(r));
  r = await api("POST", `/api/public/unlock/${code}`, { password: "abcd1234" });
  check("right password gives the destination", r.status === 200 && r.data.url === "https://example.com", show(r));
  r = await api("PATCH", `/api/qrs/${dynId}`, { password: null }, tokenA);
  check("password can be removed", r.status === 200 && r.data.qr.hasPassword === false, show(r));
  r = await rawGet(`${BASE}/r/${code}`);
  check("after removing password the link works again", r.status === 302 && r.location === "https://example.com", `${r.status} ${r.location}`);

  section("9. Changing the destination");
  r = await api("PATCH", `/api/qrs/${dynId}`, { content: "https://github.com/01-bhoomi" }, tokenA);
  check("destination can be changed", r.status === 200, show(r));
  r = await rawGet(`${BASE}/r/${code}`);
  check("the same short link now goes to the new place", r.status === 302 && r.location === "https://github.com/01-bhoomi", `${r.status} ${r.location}`);

  section("10. Another user cannot touch my data");
  r = await api("POST", "/api/auth/signup", { name: "Smoke B", email: emailB, password: pass });
  const tokenB = r.data && r.data.accessToken;
  check("second user signed up", r.status === 201 && tokenB, show(r));
  r = await api("GET", `/api/qrs/${dynId}`, undefined, tokenB);
  check("user B cannot read user A's QR", r.status === 404, show(r));
  r = await api("PATCH", `/api/qrs/${dynId}`, { title: "hacked" }, tokenB);
  check("user B cannot rename user A's QR", r.status === 404, show(r));
  r = await api("DELETE", `/api/qrs/${dynId}`, undefined, tokenB);
  check("user B cannot delete user A's QR", r.status === 404, show(r));
  r = await api("GET", `/api/qrs/${dynId}/analytics`, undefined, tokenB);
  check("user B cannot see user A's analytics", r.status === 404, show(r));
  r = await api("GET", "/api/qrs", undefined, tokenB);
  check("user B's own list is empty", r.status === 200 && r.data.qrs.length === 0, show(r));

  section("11. Delete");
  r = await api("DELETE", `/api/qrs/${staticId}`, undefined, tokenA);
  check("static QR can be deleted", r.status === 200, show(r));
  r = await api("DELETE", `/api/qrs/${dynId}`, undefined, tokenA);
  check("dynamic QR can be deleted", r.status === 200, show(r));
  r = await api("GET", `/api/qrs/${dynId}`, undefined, tokenA);
  check("deleted QR is gone", r.status === 404, show(r));
  r = await rawGet(`${BASE}/r/${code}`);
  check("deleted short link goes to the not-found page", r.status === 302 && r.location.endsWith("/link/not-found"), `${r.status} ${r.location}`);

  console.log(`\n==============================`);
  console.log(`  ${passed} passed, ${failed} failed`);
  console.log(`==============================`);
  if (failed === 0) console.log("  All backend functions work.");
  console.log(`  (Two test users were created: ${emailA} and ${emailB}. You can delete them in MongoDB Atlas.)`);
  process.exit(failed === 0 ? 0 : 1);
}

main().catch((err) => {
  console.error("\nThe test stopped because of an error:", err.message);
  process.exit(1);
});