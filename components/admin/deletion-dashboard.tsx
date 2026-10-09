"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { ArrowDown, ArrowUpRight, Check, Copy, Inbox, LogOut, RefreshCw, Search, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { StoredDeletionRequest } from "@/lib/account-deletion/store";
import type { AccountType } from "@/lib/account-deletion/contract";

const appNames = { passenger: "Passenger", driver: "Driver", both: "Both apps" };
const locales = { en: "English", ar: "Arabic", fr: "French" };
const date = (value: string) => new Date(value).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" });

export function DeletionDashboard() {
  const [requests, setRequests] = useState<StoredDeletionRequest[]>([]);
  const [cursor, setCursor] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [query, setQuery] = useState("");
  const [scope, setScope] = useState<"all" | AccountType>("all");
  const [selected, setSelected] = useState<string | null>(null);
  const [updatedAt, setUpdatedAt] = useState("");
  const [copied, setCopied] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const busy = useRef(false);
  const alive = useRef(true);

  const load = useCallback((next?: string) => {
    if (busy.current) return;
    busy.current = true;
    return fetch(`/api/admin/deletion-requests${next ? `?cursor=${encodeURIComponent(next)}` : ""}`, { cache: "no-store" }).then(async (response) => {
      if (!alive.current) return;
      setError("");
      if (response.status === 401) { setRequests([]); window.location.replace("/admin/login"); return; }
      const result = await response.json();
      if (!alive.current) return;
      if (!response.ok) { setError(result.error || "Unable to load requests."); return; }
      setRequests((previous) => {
        const merged = new Map((next ? previous : []).map((item) => [item.requestId, item]));
        for (const item of result.requests as StoredDeletionRequest[]) merged.set(item.requestId, item);
        return [...merged.values()].sort((a, b) => b.receivedAt.localeCompare(a.receivedAt));
      });
      setCursor(result.cursor);
      setUpdatedAt(new Date().toLocaleTimeString(undefined, { hour: "2-digit", minute: "2-digit" }));
    }).catch(() => { if (alive.current) setError("Unable to connect. Please try again."); })
      .finally(() => { busy.current = false; if (alive.current) setLoading(false); });
  }, []);

  function refresh(next?: string) {
    if (busy.current) return;
    setLoading(true);
    setError("");
    void load(next);
  }

  useEffect(() => {
    alive.current = true;
    void load();
    return () => { alive.current = false; };
  }, [load]);

  async function logout() {
    setSigningOut(true);
    try {
      const result = await fetch("/api/admin/session", { method: "DELETE" });
      if (!result.ok) throw new Error();
      setRequests([]); window.location.replace("/admin/login");
    } catch { setError("Could not sign out. Please try again."); setSigningOut(false); }
  }

  const detail = requests.find((item) => item.requestId === selected);
  const needle = query.trim().toLocaleLowerCase();
  const visible = requests.filter((item) => (scope === "all" || item.accountType === scope) &&
    [item.phone, item.email, item.requestId, item.reason].some((value) => value.toLocaleLowerCase().includes(needle)));

  return <div className="min-h-dvh bg-[#f8f8fa]">
    <header className="border-b bg-white">
      <div className="mx-auto flex max-w-[1440px] items-center justify-between gap-4 px-5 py-5 md:px-10">
        <div className="flex items-center gap-4"><span className="text-3xl font-bold tracking-tight text-primary">carna</span><span className="hidden border-l pl-4 text-sm text-muted-foreground sm:block">Administration</span></div>
        <Button variant="ghost" onClick={logout} disabled={signingOut}><LogOut size={16} />{signingOut ? "Signing out…" : "Sign out"}</Button>
      </div>
    </header>
    <main className="mx-auto max-w-[1440px] px-5 py-9 md:px-10 md:py-12">
      <div className="mb-8 flex flex-wrap items-start justify-between gap-5">
        <div><p className="mb-3 text-sm font-medium text-primary">Account administration</p><h1 className="text-3xl font-semibold tracking-tight md:text-4xl">Deletion requests</h1><p className="mt-3 max-w-xl text-sm leading-6 text-muted-foreground">Requests submitted by Passenger and Driver users. Select a request to see the contact details and reason.</p></div>
        <div className="flex items-center gap-4"><span className="text-xs text-muted-foreground">{updatedAt && `Updated ${updatedAt}`}</span><Button variant="outline" className="bg-white" onClick={() => refresh()} disabled={loading}><RefreshCw size={16} className={loading ? "animate-spin" : ""} />Refresh</Button></div>
      </div>
      {error && <div role="alert" className="mb-6 rounded-lg border border-destructive/20 bg-white p-4 text-sm text-destructive">{error}</div>}
      <div className="mb-5 flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap gap-1 rounded-lg border bg-white p-1" aria-label="Filter by application">
          {(["all", "passenger", "driver", "both"] as const).map((value) => <button key={value} onClick={() => setScope(value)} aria-pressed={scope === value} className={`rounded-md px-3 py-2 text-sm transition-colors focus-visible:outline-2 focus-visible:outline-primary ${scope === value ? "bg-primary text-white" : "text-muted-foreground hover:bg-muted"}`}>{value === "all" ? "All requests" : appNames[value]}</button>)}
        </div>
        <div className="relative w-full sm:w-80"><Search className="absolute left-3 top-3 text-muted-foreground" size={16} /><Input aria-label="Search loaded requests" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search loaded requests" className="h-10 bg-white pl-9" /></div>
      </div>
      <div className={`grid gap-5 ${detail ? "xl:grid-cols-[minmax(0,1fr)_360px]" : "grid-cols-1"}`}>
        <section aria-label="Requests" className="min-w-0 overflow-hidden rounded-xl border bg-white">
          <div className="flex justify-between border-b px-5 py-4 text-sm"><span className="font-medium">Received requests</span><span className="text-muted-foreground">{visible.length} shown · {requests.length} loaded</span></div>
          {loading && !requests.length ? <div role="status" className="p-12 text-center text-sm text-muted-foreground">Loading requests…</div> : !visible.length ? <div className="flex flex-col items-center px-5 py-16 text-center"><Inbox className="mb-4 text-primary" size={30} /><h2 className="font-semibold">{query || scope !== "all" ? "No matching requests" : error ? "Requests could not be loaded" : "No requests yet"}</h2><p className="mt-2 max-w-sm text-sm leading-6 text-muted-foreground">{query || scope !== "all" ? "Try a different search, change the app filter, or load more requests." : error ? "Check the message above and refresh to try again." : "New submissions from the account deletion form will appear here."}</p></div> : <ul className="divide-y">
            {visible.map((item) => <li key={item.requestId}><button onClick={() => { setSelected(item.requestId); setCopied(false); }} aria-pressed={selected === item.requestId} className={`group grid w-full gap-3 px-5 py-5 text-left transition-colors focus-visible:outline-2 focus-visible:outline-primary sm:grid-cols-[minmax(0,1fr)_120px_160px_16px] sm:items-center ${selected === item.requestId ? "bg-primary/5" : "hover:bg-muted/40"}`}>
              <div className="min-w-0"><p className="font-semibold tabular-nums" dir="ltr">{item.phone}</p><p className="mt-1 truncate text-sm text-muted-foreground">{item.email || "No email provided"}</p></div>
              <span className="w-fit rounded-md bg-muted px-2.5 py-1 text-xs font-medium">{appNames[item.accountType]}</span>
              <span className="text-xs leading-5 text-muted-foreground">{date(item.receivedAt)}</span>
              <ArrowUpRight className="hidden text-muted-foreground sm:block" size={16} />
            </button></li>)}
          </ul>}
          {cursor && <div className="border-t p-4 text-center"><Button variant="ghost" disabled={loading} onClick={() => refresh(cursor)}><ArrowDown size={15} />{loading ? "Loading…" : "Load more requests"}</Button><p className="mt-1 text-xs text-muted-foreground">Search and filters apply to loaded requests.</p></div>}
        </section>
        {detail && <aside aria-label="Request details" className="self-start rounded-xl border bg-white p-6 xl:sticky xl:top-6">
          <div className="mb-6 flex items-center justify-between"><h2 className="text-lg font-semibold">Request details</h2><Button variant="ghost" size="icon" aria-label="Close request details" onClick={() => setSelected(null)}><X size={17} /></Button></div>
          <p className="mb-6 rounded-lg bg-primary/5 p-3 text-sm leading-6 text-primary">Deletion requested. Account ownership and deletion completion have not been verified by this dashboard.</p>
          <dl className="space-y-5 text-sm">
            <div><dt className="mb-1 text-muted-foreground">Account phone</dt><dd className="font-medium" dir="ltr">{detail.phone}</dd></div>
            <div><dt className="mb-1 text-muted-foreground">Contact email</dt><dd className="break-all">{detail.email || "Not provided"}</dd></div>
            <div className="grid grid-cols-2 gap-4"><div><dt className="mb-1 text-muted-foreground">Application</dt><dd>{appNames[detail.accountType]}</dd></div><div><dt className="mb-1 text-muted-foreground">Language</dt><dd>{locales[detail.locale]}</dd></div></div>
            <div><dt className="mb-1 text-muted-foreground">Received</dt><dd>{date(detail.receivedAt)}</dd></div>
            <div><dt className="mb-2 text-muted-foreground">Reason</dt><dd dir="auto" className="whitespace-pre-wrap break-words leading-6">{detail.reason || "No reason provided."}</dd></div>
            <div><dt className="mb-2 text-muted-foreground">Reference</dt><dd className="break-all font-mono text-xs leading-5">{detail.requestId}</dd></div>
          </dl>
          <Button className="mt-5 w-full" variant="outline" onClick={async () => { try { await navigator.clipboard.writeText(detail.requestId); setCopied(true); } catch { setError("Could not copy. Select the reference text to copy it manually."); } }}>{copied ? <Check size={15} /> : <Copy size={15} />}{copied ? "Reference copied" : "Copy reference"}</Button>
        </aside>}
      </div>
      <p className="mt-6 text-xs leading-5 text-muted-foreground">Showing submitted requests only. Complete ownership verification and account deletion through your administration process.</p>
    </main>
  </div>;
}
