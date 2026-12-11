import type { ReactNode } from "react";

export function SectionHeader({ eyebrow, title, action, id }: { eyebrow: string; title: string; action?: ReactNode; id?: string }) {
  return (
    <div className="col-span-full mb-12 flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
      <div className="max-w-2xl space-y-3">
        <p className="eyebrow">{eyebrow}</p>
        <h2 id={id} className="text-3xl font-semibold tracking-tight text-balance md:text-[42px] md:leading-[1.1]">{title}</h2>
      </div>
      {action}
    </div>
  );
}
