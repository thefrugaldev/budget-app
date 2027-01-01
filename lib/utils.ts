import { clsx, type ClassValue } from "clsx"
import { extendTailwindMerge } from "tailwind-merge"

/**
 * tailwind-merge, told about the app's own type-scale tokens (`--text-hero`,
 * `--text-display` in `app/globals.css`). Without this it reads `text-hero` as
 * a text colour, so `cn("text-hero", "text-foreground")` dropped the size and
 * the Net worth hero and Category total rendered at body size.
 */
const twMerge = extendTailwindMerge({
  extend: { classGroups: { "font-size": [{ text: ["hero", "display"] }] } },
})

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}
