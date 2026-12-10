/** Renders admin-entered plain text safely: blank lines become paragraphs (no HTML is interpreted). */
export function RichText({ text }: { text: string }) {
  return <>{text.split(/\n\s*\n/).map((para, i) => <p key={i}>{para.split("\n").map((l, j) => <span key={j}>{j > 0 && <br />}{l}</span>)}</p>)}</>;
}
