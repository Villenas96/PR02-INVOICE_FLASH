import { Mascot } from "@/components/brand/mascot";
import { cn } from "@/lib/utils";

/**
 * Empty list state. `initial` (nothing created yet) shows the mascot — a
 * first-steps moment allowed by the brand book; filtered-empty results stay
 * plain so the mascot never sits next to data the user is looking for.
 */
export function EmptyState({
  title,
  description,
  initial = false,
  action,
  className,
}: {
  title: string;
  description?: string;
  initial?: boolean;
  action?: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "flex flex-col items-center rounded-2xl border border-dashed border-input bg-card px-6 py-10 text-center",
        className,
      )}
    >
      {initial ? <Mascot size="sm" className="mb-4" /> : null}
      <h2 className="text-xl font-black">{title}</h2>
      {description ? (
        <p className="mt-1 max-w-md text-sm text-muted-foreground">
          {description}
        </p>
      ) : null}
      {action ? <div className="mt-5">{action}</div> : null}
    </div>
  );
}
