import { chromium, expect } from "@playwright/test";
import { createClient } from "@supabase/supabase-js";
import { loadEnvFile } from "node:process";
loadEnvFile();
const base = process.argv[2] || "http://127.0.0.1:5173";
const client = () =>
  createClient(process.env.VITE_SUPABASE_URL, process.env.VITE_SUPABASE_KEY, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
const b = await chromium.launch({ channel: "msedge" });
try {
  const a = await b.newPage();
  const click = (page, name) =>
    page
      .getByRole("button", { name, exact: true })
      .first()
      .click({ timeout: 12000 });
  await a.goto(base);
  await click(a, "Sign in");
  await a.locator("summary").click();
  await click(a, "Create private code");
  const code = await a
    .locator("input[readonly]")
    .inputValue({ timeout: 15000 });
  await click(a, "Save profile to cloud");
  await expect(a.getByText("Synced · Sign out")).toBeVisible({
    timeout: 15000,
  });
  await click(a, "Edit profile");
  await a.locator("[name=name]").fill("CloudTest");
  await click(a, "Save profile");
  await expect(a.getByText("Welcome back, CloudTest")).toBeVisible();
  await click(a, "Synced · Sign out");
  await expect(a.getByText("Welcome back, Aarav")).toBeVisible();
  const c = await b.newPage({ viewport: { width: 390, height: 840 } });
  await c.goto(base);
  await click(c, "Sign in");
  await c.locator("summary").click();
  await c.locator("[name=code]").fill(code);
  await click(c, "Open saved profile");
  await expect(c.getByText("Welcome back, CloudTest")).toBeVisible({
    timeout: 15000,
  });
  console.log("Cloud create, update, logout and cross-browser recovery passed");
  await click(c, "Synced · Sign out");
  await expect(c.getByText("Welcome back, Aarav")).toBeVisible();
  const login = async (value) => {
    const api = client();
    const [id, password] = value.split(".");
    const { data, error } = await api.auth.signInWithPassword({
      email: id + "@profiles.kreddo.invalid",
      password,
    });
    if (error) throw Error("Unable to log in");
    return { api, id: data.user.id };
  };
  const first = await login(code),
    second = await login(
      (await client().functions.invoke("new-profile", { body: {} })).data.code,
    );
  const row = await first.api.from("profiles").select().single();
  if (row.data?.data.name !== "CloudTest") throw Error("Owner read failed");
  const other = second.api.from("profiles");
  const read = await other.select().eq("id", first.id);
  const update = await other.update({ data: {} }).eq("id", first.id).select();
  const insert = await other.upsert(row.data);
  const guest = await client().from("profiles").select();
  if (
    read.data?.length !== 0 ||
    update.data?.length !== 0 ||
    !insert.error ||
    !guest.error
  )
    throw Error("Isolation check failed");
  console.log("Guest and cross-account access denied");
  await Promise.all([first.api.auth.signOut(), second.api.auth.signOut()]);
} finally {
  await b.close();
}
