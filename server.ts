import express from "express";
import { createClient } from "@supabase/supabase-js";
import { schema } from "./engine";
import { DatabaseSync } from "node:sqlite";
import { createHash } from "node:crypto";
import { resolve } from "node:path";
import { loadEnvFile } from "node:process";
import { existsSync } from "node:fs";
if (existsSync(".env")) loadEnvFile();
const { VITE_SUPABASE_URL: url, VITE_SUPABASE_KEY: key, PORT } = process.env;
if (Boolean(url) !== Boolean(key))
  throw Error("Configure both Supabase variables");
const db = url ? null : new DatabaseSync("kreddo.sqlite");
db?.exec("create table if not exists profiles(id text primary key,data text)");
const app = express();
app.use(express.json({ limit: "256kb" }));
app.all("/api/profile", async (req, res) => {
  res.set("Cache-Control", "no-store");
  const token = req.headers.authorization?.match(/^Bearer (.+)$/)?.[1];
  if (!token) return res.sendStatus(401);
  const write = req.method === "PUT";
  if (!write && req.method !== "GET") return res.sendStatus(405);
  const parsed = schema.safeParse(req.body);
  if (write && !parsed.success) return res.sendStatus(400);
  if (db) {
    if (!/^[a-f0-9-]{36}$/.test(token)) return res.sendStatus(401);
    const id = createHash("sha256").update(token).digest("hex");
    if (write)
      db.prepare("insert or replace into profiles values(?,?)").run(
        id,
        JSON.stringify(parsed.data),
      );
    const row = db.prepare("select data from profiles where id=?").get(id);
    return res.json(row ? JSON.parse(String(row.data)) : null);
  }
  const supa = createClient(url!, key!, {
    global: { headers: { Authorization: "Bearer " + token } },
    auth: { persistSession: false },
  });
  const {
    data: { user },
  } = await supa.auth.getUser(token);
  if (!user) return res.sendStatus(401);
  const table = supa.from("profiles");
  const { data, error } = write
    ? await table.upsert({ id: user.id, data: parsed.data }).select().single()
    : await table.select().eq("id", user.id).maybeSingle();
  if (error) return res.sendStatus(503);
  res.json(data?.data ?? null);
});
if (process.argv.includes("--prod")) {
  app.use(express.static("dist"));
  app.get("/", (_, res) => res.sendFile(resolve("dist/index.html")));
} else
  app.use(
    (
      await (
        await import("vite")
      ).createServer({ server: { middlewareMode: true } })
    ).middlewares,
  );
app.listen(Number(PORT || 5173), PORT ? "0.0.0.0" : "127.0.0.1", () =>
  console.log("Kreddo ready"),
);
