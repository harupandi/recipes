import { Button } from "@/components/ui/button";

export default function Home() {
  return (
    <main className="mx-auto max-w-2xl p-6">
      <h1 className="text-3xl font-semibold">🍳 Recipes</h1>
      <p className="mt-2 text-zinc-600">Week 1 scaffold is running.</p>
      <Button className="mt-4">It works</Button>
    </main>
  );
}
