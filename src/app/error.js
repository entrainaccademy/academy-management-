"use client";
import { Button } from "@/components/ui/button";
export default function Error({ reset }) { return <main className="mx-auto max-w-5xl p-8"><h1 className="text-xl font-semibold">Something went wrong</h1><p className="my-4 text-stone-600">Please try again.</p><Button onClick={reset}>Retry</Button></main>; }
