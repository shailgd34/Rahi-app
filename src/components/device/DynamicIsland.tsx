export function DynamicIsland() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none mx-auto flex h-[35px] w-[122px] items-center justify-between rounded-full bg-[#050507] px-3 shadow-[inset_0_0_0_1px_rgba(255,255,255,0.08)]"
    >
      <span className="h-2.5 w-2.5 rounded-full bg-[#111827] ring-1 ring-white/5" />
      <span className="flex h-3 w-3 items-center justify-center rounded-full bg-[#0F172A] ring-1 ring-white/10">
        <span className="h-1.5 w-1.5 rounded-full bg-[#1E3A8A]/70" />
      </span>
    </div>
  );
}
