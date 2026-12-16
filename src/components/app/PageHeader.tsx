import type { ReactNode } from "react";

export function PageHeader({
  title,
  description,
  children,
}: {
  title: string;
  description?: string;
  children?: ReactNode;
}) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-3">
      <div>
        <h1 className="font-display text-2xl font-normal leading-[30px] tracking-[-0.15px] text-[#0a0a0a]">
          {title}
        </h1>
        {description && <p className="mt-1 text-[13px] leading-[19.5px] text-[#5c5c5c]">{description}</p>}
      </div>
      {children && <div className="flex flex-wrap gap-2">{children}</div>}
    </div>
  );
}
