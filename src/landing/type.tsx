import type { CSSProperties } from "react";

/** Where the stencil cut crosses each letter: "v" runs top to bottom, "h" side to side, at a percentage of the letter box. */
const CUTS: Record<string, ["v" | "h", number]> = {
  W: ["v", 50], O: ["v", 50], R: ["v", 29], K: ["v", 27], U: ["v", 50], T: ["h", 21], F: ["v", 29], E: ["v", 29], S: ["v", 50],
  H: ["v", 29], I: ["h", 52], Y: ["h", 50], N: ["v", 29], X: ["h", 50], C: ["v", 52], A: ["h", 62], L: ["v", 46], D: ["v", 46], M: ["v", 50], V: ["v", 50], P: ["v", 29],
};

export function Letters({ text, stencil = false, className = "" }: { text: string; stencil?: boolean; className?: string }) {
  return [...text].map((ch, i) => {
    const cut = stencil ? CUTS[ch] : undefined;
    return (
      <span
        key={i}
        className={`${className}${stencil ? " ld-st" : ""}${cut ? " ld-cut" : ""}`}
        style={cut && ({ "--dir": cut[0] === "v" ? "90deg" : "180deg", "--cut": `${cut[1]}%` } as CSSProperties)}
      >
        {ch === " " ? "\u00a0" : ch}
      </span>
    );
  });
}

/** One giant scrolling row: the phrase six times over, so a sixth of its width is one full loop. */
export function Row({ text, className }: { text: string; className: string }) {
  return (
    <div className={`ld-row ${className}`} aria-hidden="true">
      {Array.from({ length: 6 }, (_, n) => (
        <span key={n} className="ld-rep">
          {text.split(" ").map((word) => (
            <span key={word} className="ld-word"><Letters text={word} stencil /></span>
          ))}
        </span>
      ))}
    </div>
  );
}
