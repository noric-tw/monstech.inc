import { MascotEmptyState } from "@/components/sections/mascot-empty-state";

export default function NotFound() {
  return (
    <section className="container-shell py-20">
      <MascotEmptyState
        title="The signal you were looking for isn’t on this frequency."
        body="This page may have moved, the archive reference may be outdated, or the coordinate never existed. Let’s get you back to the Monstech observation station."
        ctaLabel="Return to homepage"
        ctaHref="/"
      />
    </section>
  );
}
