/* A link that doesn't work says so. It never opens a screen that looks fine and reaches nobody. */
import type { CSSProperties } from "react";

const page = (background: string, color: string): CSSProperties => ({ boxSizing: "border-box", minHeight: "100dvh", padding: "24px 20px", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 20, textAlign: "center", background, color, fontFamily: "'Anek Latin','Anek Devanagari',system-ui,sans-serif" });

export function BadLink({ cook }: { cook?: boolean }) {
  if (cook) return (
    <main lang="hi" style={{ ...page("#FFC93C", "#14161F"), fontFamily: "'Anek Devanagari','Anek Latin',system-ui,sans-serif" }}>
      <svg width="120" height="120" viewBox="0 0 100 100" fill="none" stroke="#14161F" strokeWidth="9" strokeLinecap="round" aria-hidden="true"><path d="M16 16l68 68M84 16L16 84" /></svg>
      <h1 style={{ margin: 0, fontSize: 38, lineHeight: "48px", fontWeight: 800 }}>यह लिंक अब नहीं चलता</h1>
      <p style={{ margin: 0, fontSize: 24, lineHeight: "34px", fontWeight: 600 }}>कोकिलाबेन से नया लिंक माँगिए।</p>
    </main>
  );
  return (
    <main style={page("#1D3FB8", "#FFFFFF")}>
      <h1 style={{ margin: 0, fontSize: 28, lineHeight: "34px", fontWeight: 700 }}>This link doesn&apos;t work</h1>
      <p style={{ margin: 0, fontSize: 17, lineHeight: "24px", maxWidth: 340 }}>Check that you copied all of it.</p>
      <a href="/first" style={{ display: "grid", placeItems: "center", minHeight: 52, padding: "0 24px", borderRadius: 14, background: "#FFFFFF", color: "#1D3FB8", fontSize: 18, fontWeight: 700, textDecoration: "none" }}>Open Rasoda</a>
    </main>
  );
}
