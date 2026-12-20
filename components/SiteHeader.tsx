import Image from "next/image";
import { OWNER } from "@/lib/site";

/** Name, role and photo at the top of the page. */
export function SiteHeader() {
  return (
    <header>
      <div className="flex items-center justify-between gap-6">
        <div>
          <h1 className="text-[34px]/tight font-semibold tracking-[-0.02em] text-ink sm:text-[44px]/tight">
            {OWNER.name}
          </h1>
          <p className="mt-2 text-[17px]">{OWNER.role}</p>
        </div>
        <Image
          src={OWNER.avatarSrc}
          alt={`Photo of ${OWNER.name}`}
          width={128}
          height={128}
          className="size-24 shrink-0 rounded-full object-cover ring-2 ring-blue sm:size-32"
          priority
        />
      </div>
    </header>
  );
}
