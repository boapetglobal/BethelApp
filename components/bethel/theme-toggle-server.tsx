import { cookies } from "next/headers";

import { ThemeToggle } from "@/components/bethel/theme-toggle";
import { THEME_COOKIE, parseThemeChoice } from "@/components/bethel/theme-script";

/**
 * Server wrapper: reads the persisted choice from the cookie so the client
 * component can render the correct icon on its first pass.
 */
export async function ThemeToggleServer() {
  const cookieStore = await cookies();
  const theme = parseThemeChoice(cookieStore.get(THEME_COOKIE)?.value);
  return <ThemeToggle initialTheme={theme} />;
}
