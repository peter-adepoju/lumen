"use client";
import { useState } from "react";
import { lifeOsToken, talkToLifeOs } from "@/lib/lifeos";
import { store, useStore } from "@/lib/store/store";
import { Button, Card, Row } from "@/components/ui";

/**
 * The token that lets Lumen and Life OS hear each other.
 *
 * Life OS keeps the rest of the week: deadlines, mail, what is owed.
 * With this, it also knows how the learning is going, and can hand Lumen
 * a link to save or a line for the journal. Lumen does the saving. There
 * is no way in from outside, because there is nothing here to get into.
 */
export function LifeOsCard() {
  useStore();
  const connected = Boolean(lifeOsToken());
  const [value, setValue] = useState("");
  const [busy, setBusy] = useState(false);
  const [said, setSaid] = useState("");

  async function connect(e: React.FormEvent) {
    e.preventDefault();
    const token = value.trim();
    if (!token) return;
    setBusy(true);
    await store.set("lifeos", { token });
    const out = await talkToLifeOs().catch(() => null);
    setBusy(false);
    setValue("");
    setSaid(out?.said ? "Life OS has heard from Lumen." : "Saved. Life OS did not answer just now, so Lumen will try again.");
  }

  return (
    <Card className="flex flex-col">
      <span className="eyebrow mb-1">Life OS</span>
      {connected ? (
        <>
          <p className="text-[13px] text-muted">
            Life OS can see your streak, your lumens, how many cards are due and what you have saved
            to get to. It can ask Lumen to save a link, mark one done or keep a line in the journal,
            and nothing else.
          </p>
          <Row>
            <span className="min-w-0 flex-1 text-[13px]">Connected</span>
            <Button variant="ghost" size="sm" onClick={() => { void store.set("lifeos", { token: "" }); setSaid("Disconnected."); }}>
              Disconnect
            </Button>
          </Row>
        </>
      ) : (
        <>
          <p className="mb-2 text-[13px] text-muted">
            Life OS keeps the rest of your week. Paste the token from its Your apps page and Lumen
            will tell it how the learning is going, and pick up anything you ask for there.
          </p>
          <form className="flex gap-2" onSubmit={connect}>
            <label htmlFor="lifeos-token" className="sr-only">Life OS token</label>
            <input id="lifeos-token" type="password" value={value} onChange={e => setValue(e.target.value)}
              placeholder="Paste the token" autoComplete="off"
              className="min-w-0 flex-1 rounded-[10px] border border-border bg-surface px-3 py-2" />
            <Button variant="ghost" size="sm" type="submit" disabled={busy || !value.trim()}>Connect</Button>
          </form>
        </>
      )}
      {said && <p className="mt-2 text-[12.5px] text-muted">{said}</p>}
    </Card>
  );
}
