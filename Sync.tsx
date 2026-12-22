import { useState, useEffect } from "react";
import type { SupabaseClient } from "@supabase/supabase-js";
export function Sync({
  client,
  finish,
}: {
  client: SupabaseClient;
  finish: (copy: boolean) => Promise<void>;
}) {
  const [code, setCode] = useState(""),
    [busy, setBusy] = useState(false),
    [msg, set] = useState("");
  const [google, enable] = useState<boolean | null>(null);
  useEffect(() => {
    const controller = new AbortController();
    fetch(import.meta.env.VITE_SUPABASE_URL + "/auth/v1/settings", {
      headers: { apikey: import.meta.env.VITE_SUPABASE_KEY },
      signal: AbortSignal.any([controller.signal, AbortSignal.timeout(6000)]),
      cache: "no-store",
    })
      .then((r) => r.json())
      .then((v) => enable(v.external?.google === true))
      .catch(() => enable(false));
    return () => controller.abort();
  }, []);
  async function startGoogle() {
    setBusy(true);
    try {
      const { error } = await client.auth.signInWithOAuth({
        provider: "google",
        options: {
          redirectTo: location.origin + location.pathname,
          queryParams: { prompt: "select_account" },
        },
      });
      if (error) throw error;
    } catch {
      set("Google sign-in could not start. Please retry.");
      setBusy(false);
    }
  }
  async function create() {
    setBusy(true);
    set("");
    try {
      const { data, error } = await client.functions.invoke("new-profile", {
        body: {},
      });
      if (error || !data.code) throw Error();
      setCode(data.code);
    } catch {
      set("Unable to create a profile. Please try again later.");
    } finally {
      setBusy(false);
    }
  }
  async function login(value: string, copy: boolean) {
    const parts = value.trim().split(".");
    if (parts.length !== 2 || !parts.every((x) => /^[a-f0-9-]{36}$/.test(x)))
      return set("Check the full sync code.");
    setBusy(true);
    set("");
    try {
      const { error } = await client.auth.signInWithPassword({
        email: parts[0] + "@profiles.kreddo.invalid",
        password: parts[1],
      });
      if (error) throw Error();
      await finish(copy);
    } catch {
      set("Could not sync. Check the code and your connection.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="coach">
      {google === null ? (
        <p>Checking sign-in options…</p>
      ) : google ? (
        <>
          <p>
            Sign in or create a Kreddo account. New accounts start with a blank
            profile. Your demo stays on this device.
          </p>
          <button className="primary" disabled={busy} onClick={startGoogle}>
            Continue with Google
          </button>
        </>
      ) : (
        <p>Google sign-in is unavailable. You can keep exploring as a guest.</p>
      )}
      <details>
        <summary>
          {google
            ? "Recover an existing code profile"
            : "Use a private sync code"}
        </summary>
        <p>
          Use fictional data. Your private code is your login on any device.
          Anyone with it can open this profile. There is no email recovery.
        </p>
        {code ? (
          <>
            <label>
              Save this private code
              <input readOnly value={code} onFocus={(e) => e.target.select()} />
            </label>
            <button
              className="chip"
              onClick={async () => {
                try {
                  await navigator.clipboard.writeText(code);
                  set("Copied. Store it in a password manager.");
                } catch {
                  set("Select the code and copy it manually.");
                }
              }}
            >
              Copy code
            </button>
            <p>
              Continuing copies the current demo profile to Supabase. Your local
              copy stays on this device.
            </p>
            <button
              disabled={busy}
              className="primary"
              onClick={() => login(code, true)}
            >
              Save profile to cloud
            </button>
          </>
        ) : (
          <>
            {google === false && (
              <button className="primary" disabled={busy} onClick={create}>
                {busy ? "Connecting…" : "Create private code"}
              </button>
            )}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                login(String(new FormData(e.currentTarget).get("code")), false);
              }}
            >
              <label>
                Already have a sync code?
                <input
                  required
                  name="code"
                  type="password"
                  autoComplete="off"
                  placeholder="Paste private code"
                />
              </label>
              <button disabled={busy} className="chip">
                Open saved profile
              </button>
            </form>
          </>
        )}
      </details>
      <p role="status">{msg}</p>
    </div>
  );
}
