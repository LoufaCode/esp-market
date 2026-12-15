"use client";

export function Toggle({
  on,
  onChange,
  label,
  big = false,
}: {
  on: boolean;
  onChange: (v: boolean) => void;
  label: string;
  big?: boolean;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      aria-label={label}
      onClick={() => onChange(!on)}
      className={`relative shrink-0 rounded-full transition-colors ${on ? "bg-wa" : "bg-[#c7c7cd]"} ${
        big ? "h-9 w-16" : "h-7 w-12"
      }`}
    >
      <span
        className={`absolute top-1 rounded-full bg-white shadow transition-all ${big ? "h-7 w-7" : "h-5 w-5"} ${
          on ? (big ? "left-8" : "left-6") : "left-1"
        }`}
      />
    </button>
  );
}
