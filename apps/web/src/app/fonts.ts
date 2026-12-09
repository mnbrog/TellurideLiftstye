import localFont from "next/font/local";

/*
 * Self-hosted variable fonts (SIL Open Font License; see src/fonts/OFL-*.txt).
 * next/font adds size-adjusted fallbacks, so swapping in the font doesn't
 * shift the layout. Theme presets use them through these CSS variables, and
 * browsers only download a face that something on the page uses.
 *
 * Newsreader's upright face carries the optical-size axis: large headings
 * draw with the finer display cut, body text with the sturdier text cut.
 */
export const newsreader = localFont({
  src: [
    { path: "../fonts/newsreader-latin-opsz-normal.woff2", style: "normal", weight: "200 800" },
  ],
  variable: "--font-newsreader",
  display: "swap",
  fallback: ["Georgia", "serif"],
  adjustFontFallback: "Times New Roman",
});

/** Italic is for the odd emphasised word, so it isn't preloaded. Used via `.serif-italic`. */
export const newsreaderItalic = localFont({
  src: [
    { path: "../fonts/newsreader-latin-wght-italic.woff2", style: "italic", weight: "200 800" },
  ],
  variable: "--font-newsreader-italic",
  display: "swap",
  fallback: ["Georgia", "serif"],
  preload: false,
});

export const instrumentSans = localFont({
  src: [
    {
      path: "../fonts/instrument-sans-latin-wght-normal.woff2",
      style: "normal",
      weight: "400 700",
    },
  ],
  variable: "--font-instrument-sans",
  display: "swap",
  fallback: ["system-ui", "Arial", "sans-serif"],
  adjustFontFallback: "Arial",
});

export const inter = localFont({
  src: [{ path: "../fonts/inter-latin-wght-normal.woff2", style: "normal", weight: "100 900" }],
  variable: "--font-inter",
  display: "swap",
  fallback: ["system-ui", "Arial", "sans-serif"],
  adjustFontFallback: "Arial",
  preload: false,
});
