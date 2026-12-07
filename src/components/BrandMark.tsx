import React from "react";

interface BrandMarkProps {
  size?: "sm" | "md";
}

export default function BrandMark({ size = "md" }: BrandMarkProps) {
  const iconClasses =
    size === "sm"
      ? "w-8 h-8 rounded-lg"
      : "w-8 h-8 sm:w-10 sm:h-10 rounded-xl";
  const textClasses =
    size === "sm"
      ? "text-lg"
      : "text-[20px] sm:text-2xl";

  return (
    <span className="inline-flex items-center gap-2 sm:gap-2.5 select-none">
      <img
        src="/icon-192.png"
        alt="GigLizard logo"
        width={40}
        height={40}
        className={`${iconClasses} bg-white p-0.5 object-contain shadow-sm ring-1 ring-white/20 shrink-0`}
      />
      <span
        className={`font-sans ${textClasses} font-extrabold tracking-[-0.03em] text-white whitespace-nowrap leading-none inline-flex items-baseline`}
      >
        <span>G</span>
        <span className="relative inline-block">
          <span>i</span>
          <span
            aria-hidden="true"
            className="pointer-events-none absolute left-1/2 -translate-x-1/2 top-[0.07em] w-[0.23em] h-[0.23em] rounded-[2px] bg-[#65A30D] sm:bg-[#4ADE80]"
          />
        </span>
        <span>gLizard</span>
      </span>
    </span>
  );
}
