"use client";
import { Button } from "@/components/ui/button";

export default function Error({ error, reset }) {
  return (
    <main className="mx-auto max-w-5xl p-8">
      <h1 className="text-xl font-semibold">Something went wrong</h1>
      <p className="my-4 text-stone-600">Please try again.</p>
      {process.env.NODE_ENV !== "production" && error?.message && <pre className="mb-4 max-h-60 overflow-auto whitespace-pre-wrap rounded-lg bg-stone-100 p-3 text-xs text-stone-700">{error.message}</pre>}
      <Button onClick={reset}>Retry</Button>
    </main>
  );
}
