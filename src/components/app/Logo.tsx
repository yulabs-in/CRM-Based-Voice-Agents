import { cn } from "@/lib/utils";

export function Logo({ className, showText = true }: { className?: string; showText?: boolean }) {
  return (
    <span className={cn("inline-flex items-center", className)}>
      <img
        src={showText ? "/logo.png" : "/logo-mark.png"}
        alt="Yulabs"
        className={cn(
          "select-none object-contain",
          showText ? "h-6 w-auto" : "size-6",
        )}
      />
    </span>
  );
}
