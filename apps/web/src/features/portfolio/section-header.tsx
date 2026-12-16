import type { ReactNode } from "react";

export function SectionHeader({ eyebrow, title, action, id, as: H = "h2" }: { eyebrow: string; title: string; action?: ReactNode; id?: string; as?: "h1" | "h2" }) {
  return (
    <div className="reveal col-span-full mb-8 flex flex-col gap-6 md:mb-10 md:flex-row md:items-end md:justify-between">
      <div className="max-w-2xl space-y-3">
        <p className="eyebrow">{eyebrow}</p>
        <H id={id} className="text-3xl font-semibold tracking-tight text-balance md:text-[42px] md:leading-[1.1]">{title}</H>
      </div>
      {action}
    </div>
  );
}
