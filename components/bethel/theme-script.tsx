/**
 * Pre-paint theme resolution.
 *
 * Why an inline script: the server knows the user's *choice* (cookie), but it
 * cannot know the operating system's colour scheme. Resolving that before the
 * first paint is the only way to avoid a white flash for dark-mode users.
 *
 * The string is static and contains no interpolated input, so it introduces no
 * injection surface. It is the only inline script in the application.
 */
const THEME_SCRIPT = `(function(){try{
var d=document.documentElement;
var t=d.getAttribute('data-theme')||'system';
var m=window.matchMedia('(prefers-color-scheme: dark)');
function resolve(){d.setAttribute('data-resolved',t==='dark'?'dark':t==='light'?'light':(m.matches?'dark':'light'));}
resolve();
if(t==='system'){if(m.addEventListener){m.addEventListener('change',resolve);}else if(m.addListener){m.addListener(resolve);}}
}catch(e){}})();`;

export const THEME_COOKIE = "bethel-theme";

export type ThemeChoice = "light" | "dark" | "system";

export function parseThemeChoice(value: string | undefined): ThemeChoice {
  return value === "light" || value === "dark" ? value : "system";
}

export function ThemeScript() {
  return <script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} />;
}
