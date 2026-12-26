import * as React from "react";

import { cn } from "../../lib/utils";

function Input({ className, type, ...props }: React.ComponentProps<"input">) {
  return (
    <input
      type={type}
      data-slot="input"
      className={cn(
        "h-11 w-full min-w-0 rounded-xl border border-line bg-white px-4 text-base text-ink outline-none transition-colors placeholder:text-ink-faint focus-visible:border-sky-deep focus-visible:ring-2 focus-visible:ring-sky-deep/15 disabled:cursor-not-allowed disabled:opacity-50",
        className
      )}
      {...props}
    />
  );
}

export { Input };
