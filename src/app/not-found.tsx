import Link from "next/link";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <div className="mx-auto max-w-md py-16 text-center">
      <p className="font-mono text-sm text-muted-foreground">404</p>
      <h1 className="mt-2 text-3xl font-bold">Nothing here</h1>
      <p className="mt-3 text-muted-foreground">
        That page doesn&apos;t exist — maybe the challenge was removed or the
        link is off by a character.
      </p>
      <Button asChild className="mt-6">
        <Link href="/">Back to challenges</Link>
      </Button>
    </div>
  );
}
