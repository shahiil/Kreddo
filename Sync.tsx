import { useState } from "react";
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
          <button className="primary" disabled={busy} onClick={create}>
            {busy ? "Connecting…" : "Create private code"}
          </button>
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
      <p role="status">{msg}</p>
    </div>
  );
}
