/**
 * Pre-paint theme resolution.
 *
 * There are only two states: light and dark. The server knows the choice from
 * the cookie; this script writes the resolved attribute before first paint so
 * there is no flash. No operating-system mode is consulted.
 */
const THEME_SCRIPT = `(function(){try{
var d=document.documentElement;
var t=d.getAttribute('data-theme')||'light';
d.setAttribute('data-resolved',t==='dark'?'dark':'light');
}catch(e){}})();`;

export const THEME_COOKIE = "bethel-theme";

export type ThemeChoice = "light" | "dark";

export function parseThemeChoice(value: string | undefined): ThemeChoice {
  return value === "dark" ? "dark" : "light";
}

export function ThemeScript() {
  return <script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} />;
}
