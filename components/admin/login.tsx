"use client";

import { useRef, useState, type FormEvent } from "react";
import { ArrowRight, LockKeyhole } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export function AdminLogin() {
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const busy = useRef(false);
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy.current) return;
    busy.current = true; setLoading(true); setError("");
    const form = new FormData(event.currentTarget);
    try {
      const response = await fetch("/api/admin/session", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username: form.get("username"), password: form.get("password") }),
      });
      const result = await response.json();
      if (!response.ok) { setError(result.error || "Unable to sign in."); return; }
      window.location.replace("/admin/deletion-requests");
    } catch { setError("Unable to connect. Please try again."); }
    finally { busy.current = false; setLoading(false); }
  }
  return <main className="flex min-h-dvh items-center justify-center bg-[#f6f5f8] px-5 py-12">
    <div className="w-full max-w-sm">
      <div className="mb-10 flex items-center gap-3"><span className="text-3xl font-bold tracking-tight text-primary">carna</span><span className="border-l pl-3 text-sm text-muted-foreground">Administration</span></div>
      <div className="mb-5 inline-flex rounded-xl border bg-white p-3 text-primary"><LockKeyhole size={24} /></div>
      <h1 className="text-3xl font-semibold tracking-tight">Welcome back</h1>
      <p className="mb-8 mt-3 text-sm leading-6 text-muted-foreground">Sign in to view account deletion requests from Passenger and Driver.</p>
      <form onSubmit={submit} className="space-y-5">
        <div className="space-y-2"><Label htmlFor="username">Username</Label><Input className="h-11 bg-white" id="username" name="username" autoComplete="username" required maxLength={256} disabled={loading} /></div>
        <div className="space-y-2"><Label htmlFor="password">Password</Label><Input className="h-11 bg-white" id="password" name="password" type="password" autoComplete="current-password" required maxLength={256} disabled={loading} /></div>
        {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
        <Button className="h-11 w-full justify-between" disabled={loading}>{loading ? "Signing in…" : "Sign in"}<ArrowRight size={17} /></Button>
      </form>
      <p className="mt-8 text-xs text-muted-foreground">Carna account administration</p>
    </div>
  </main>;
}
