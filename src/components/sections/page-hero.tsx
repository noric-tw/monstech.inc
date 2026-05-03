import { ReactNode } from "react";

type PageHeroProps = {
  eyebrow: string;
  title: string;
  description: string;
  aside?: ReactNode;
};

export function PageHero({ eyebrow, title, description, aside }: PageHeroProps) {
  return (
    <section className="container-shell py-14">
      <div className="grid gap-8 xl:grid-cols-[1.05fr_0.95fr] xl:items-end">
        <div>
          <p className="text-xs uppercase tracking-[0.34em] text-[#49D6E5]">{eyebrow}</p>
          <h1 className="mt-5 max-w-5xl text-5xl text-white lg:text-6xl">{title}</h1>
          <p className="mt-6 max-w-3xl text-lg leading-8 text-[#C7D2E7]">{description}</p>
        </div>
        {aside ? <div>{aside}</div> : null}
      </div>
    </section>
  );
}
