import localFont from "next/font/local";

/*
 * Self-hosted variable fonts (SIL Open Font License; see src/fonts/OFL-*.txt).
 * next/font adds size-adjusted fallbacks, so swapping in the font doesn't
 * shift the layout. Theme presets use them through these CSS variables; a
 * tenant that sets its own font stack in config doesn't download them, because
 * browsers only fetch a font face that something on the page uses.
 */
export const newsreader = localFont({
  src: [
    { path: "../fonts/newsreader-latin-wght-normal.woff2", style: "normal", weight: "200 800" },
    { path: "../fonts/newsreader-latin-wght-italic.woff2", style: "italic", weight: "200 800" },
  ],
  variable: "--font-newsreader",
  display: "swap",
  fallback: ["Georgia", "serif"],
  adjustFontFallback: "Times New Roman",
});

export const inter = localFont({
  src: [{ path: "../fonts/inter-latin-wght-normal.woff2", style: "normal", weight: "100 900" }],
  variable: "--font-inter",
  display: "swap",
  fallback: ["system-ui", "Arial", "sans-serif"],
  adjustFontFallback: "Arial",
});
