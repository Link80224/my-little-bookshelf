"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";

export default function SignInPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    const supabase = createSupabaseBrowserClient();
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    setLoading(false);
    if (error) { setError(error.message); return; }
    router.push("/shelves");
  }

  return (
    <main className="min-h-screen flex items-center justify-center bg-parchment text-cocoa font-serif">
      <form onSubmit={onSubmit} className="bg-cream p-8 rounded shadow-md w-full max-w-sm">
        <h1 className="text-3xl mb-6 text-center">Welcome back</h1>
        <label className="block mb-3">
          <span className="block text-sm mb-1">Email</span>
          <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} className="w-full border border-shelfGold rounded px-3 py-2 bg-white" />
        </label>
        <label className="block mb-4">
          <span className="block text-sm mb-1">Password</span>
          <input type="password" required value={password} onChange={(e) => setPassword(e.target.value)} className="w-full border border-shelfGold rounded px-3 py-2 bg-white" />
        </label>
        {error && <p className="text-red-700 text-sm mb-3">{error}</p>}
        <button type="submit" disabled={loading} className="w-full bg-cocoa text-parchment rounded py-2 disabled:opacity-50">
          {loading ? "Signing in..." : "Sign in"}
        </button>
        <p className="text-sm text-center mt-4">
          New here? <a href="/signup" className="underline">Create an account</a>
        </p>
      </form>
    </main>
  );
}
