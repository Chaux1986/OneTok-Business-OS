import { createApp } from "./src/bootstrap/app.ts";

const app = await createApp();

const email = `smoke-${Date.now()}@example.com`;
const password = "Sm0keTest!pass";

const reg = await app.inject({
  method: "POST",
  url: "/api/auth/register",
  payload: { email, password, firstName: "Smoke", companyName: "Smoke Co" },
});

console.log("register status:", reg.statusCode);
const regBody = reg.json();
console.log("register has access token:", !!regBody?.data?.token, "| refreshToken NOT in body:", !regBody?.data?.refreshToken);
if (regBody?.data?.refreshToken) throw new Error("refreshToken leaked in register response body");

const refreshCookie = reg.cookies.find((c) => c.name === "otk_refresh");
console.log("register otk_refresh cookie:", refreshCookie ? JSON.stringify({
  httpOnly: refreshCookie.httpOnly,
  sameSite: refreshCookie.sameSite,
  path: refreshCookie.path,
  secure: refreshCookie.secure,
  maxAge: refreshCookie.maxAge,
  valueLen: refreshCookie.value?.length,
}) : "MISSING");

if (!refreshCookie) throw new Error("No otk_refresh cookie on register");
if (!refreshCookie.httpOnly) throw new Error("Cookie is not HttpOnly");
if (refreshCookie.sameSite !== "Lax" && refreshCookie.sameSite !== "lax") throw new Error("Cookie is not SameSite=Lax");

const token1 = regBody.data.token;

const ref = await app.inject({
  method: "POST",
  url: "/api/auth/refresh",
  payload: {},
  cookies: { otk_refresh: refreshCookie.value },
});
console.log("refresh via cookie status:", ref.statusCode);
const refBody = ref.json();
console.log("refresh has new access token:", !!refBody?.data?.token);
if (ref.statusCode !== 200 || !refBody?.data?.token) throw new Error("Refresh via cookie failed");

const rotated = ref.cookies.find((c) => c.name === "otk_refresh");
console.log("refresh rotated cookie:", !!rotated && rotated.value !== refreshCookie.value);
if (!rotated || rotated.value === refreshCookie.value) throw new Error("Refresh did not rotate the cookie");

const token2 = refBody.data.token;

const meNew = await app.inject({
  method: "GET",
  url: "/api/auth/me",
  headers: { authorization: `Bearer ${token2}` },
});
console.log("/auth/me with rotated token status:", meNew.statusCode);
if (meNew.statusCode !== 200) throw new Error("/auth/me with rotated token failed");

const meOld = await app.inject({
  method: "GET",
  url: "/api/auth/me",
  headers: { authorization: `Bearer ${token1}` },
});
console.log("/auth/me with pre-rotation token status:", meOld.statusCode, "(expect 401: old session revoked by rotation)");
if (meOld.statusCode !== 401) throw new Error("Pre-rotation access token still valid");

const noToken = await app.inject({
  method: "POST",
  url: "/api/auth/refresh",
  payload: {},
});
console.log("refresh without cookie/body status:", noToken.statusCode);
if (noToken.statusCode !== 400) throw new Error("Refresh without token should be 400");

const bodyTokenOnly = await app.inject({
  method: "POST",
  url: "/api/auth/refresh",
  payload: { refreshToken: refreshCookie.value },
});
console.log("refresh with body-only refreshToken status:", bodyTokenOnly.statusCode);
if (bodyTokenOnly.statusCode !== 400) throw new Error("Body refreshToken should be rejected");

const out = await app.inject({
  method: "POST",
  url: "/api/auth/logout",
  headers: { authorization: `Bearer ${token2}` },
  cookies: { otk_refresh: rotated.value },
});
console.log("logout status:", out.statusCode);
const cleared = out.cookies.find((c) => c.name === "otk_refresh");
console.log("logout cleared cookie:", cleared ? JSON.stringify({ maxAge: cleared.maxAge, expires: cleared.expires, valueLen: cleared.value?.length }) : "no cookie header");
if (out.statusCode !== 200) throw new Error("logout failed");

const meAfter = await app.inject({
  method: "GET",
  url: "/api/auth/me",
  headers: { authorization: `Bearer ${token2}` },
});
console.log("/auth/me after logout status:", meAfter.statusCode);
if (meAfter.statusCode === 200) throw new Error("Session still active after logout");

const refreshAfter = await app.inject({
  method: "POST",
  url: "/api/auth/refresh",
  payload: {},
  cookies: { otk_refresh: rotated.value },
});
console.log("refresh after logout status:", refreshAfter.statusCode);
if (refreshAfter.statusCode !== 401) throw new Error("Revoked refresh token still accepted");

console.log("SMOKE TEST PASSED");
process.exit(0);
