import Link from "next/link";
import { Layers } from "lucide-react";
import { cn } from "@/lib/utils";

export function Logo({
  href = "/",
  inverted = false,
}: {
  href?: string;
  inverted?: boolean;
}) {
  return (
    <Link href={href} className="inline-flex items-center gap-2.5 font-semibold">
      <span
        className={cn(
          "flex h-9 w-9 items-center justify-center rounded-xl",
          inverted
            ? "bg-indigo-500 text-white shadow-lg shadow-indigo-500/30"
            : "bg-indigo-600 text-white shadow-sm",
        )}
      >
        <Layers className="h-5 w-5" />
      </span>
      <span
        className={cn(
          "text-base tracking-tight",
          inverted ? "text-white" : "text-slate-900",
        )}
      >
        CourseForge <span className="text-indigo-500">AI</span>
      </span>
    </Link>
  );
}
