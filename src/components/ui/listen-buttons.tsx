import Link from "next/link";
import { Headphones, Radio, Waves } from "lucide-react";

const platforms = [
  { name: "Apple Podcasts", icon: Headphones, href: "#" },
  { name: "Spotify", icon: Waves, href: "#" },
  { name: "YouTube", icon: Radio, href: "#" },
];

export function ListenButtons() {
  return (
    <div className="flex flex-wrap gap-3">
      {platforms.map((platform) => {
        const Icon = platform.icon;
        return (
          <Link
            key={platform.name}
            href={platform.href}
            className="inline-flex items-center rounded-full border border-white/10 bg-white/5 px-4 py-2.5 text-sm text-[#F4F7FB] transition hover:border-[#49D6E5]/30 hover:bg-white/10"
          >
            <Icon className="mr-2 h-4 w-4 text-[#49D6E5]" />
            {platform.name}
          </Link>
        );
      })}
    </div>
  );
}
