import { loadFont as loadMono } from "@remotion/google-fonts/IBMPlexMono";
import { loadFont as loadSans } from "@remotion/google-fonts/SourceSans3";
import { loadFont as loadSerif } from "@remotion/google-fonts/SourceSerif4";

const latin = ["latin"] as const;

/** Serif de títulos. Misma familia que acompaña a Source Sans, usada en la presentación. */
export const serif = loadSerif("normal", {
  weights: ["400", "600"],
  subsets: [...latin],
}).fontFamily;

export const serifItalic = loadSerif("italic", {
  weights: ["400"],
  subsets: [...latin],
}).fontFamily;

export const sans = loadSans("normal", {
  weights: ["400", "600"],
  subsets: [...latin],
}).fontFamily;

export const mono = loadMono("normal", {
  weights: ["400", "500"],
  subsets: [...latin],
}).fontFamily;
