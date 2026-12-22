import { chromium, expect } from "@playwright/test";
const b = await chromium.launch({ channel: "msedge" });
try {
  const p = await b.newPage();
  await p.route("**/auth/v1/settings", (r) =>
    r.fulfill({ json: { external: { google: true } } }),
  );
  await p.route("**/auth/v1/authorize?*", (r) =>
    r.fulfill({ body: "OAuth redirect captured" }),
  );
  await p.goto("http://127.0.0.1:5173");
  await p.getByRole("button", { name: "Sign in", exact: true }).click();
  const request = p.waitForRequest("**/auth/v1/authorize?*");
  await p.getByText("Continue with Google").click();
  const query = new URL((await request).url()).searchParams;
  expect(query.get("provider")).toBe("google");
  expect(query.get("redirect_to")).toBe("http://127.0.0.1:5173/");
  expect(query.get("code_challenge")).toBeTruthy();
  console.log("Mocked provider redirect and PKCE challenge passed");
} finally {
  await b.close();
}
