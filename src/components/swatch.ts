// Display colours for variant colour names. Unknown names fall back to a neutral clay.
const MAP: Record<string, string> = {
  camel: "#b98a5e", ink: "#1f2430", stone: "#cbbfa8", midnight: "#1b2233", sand: "#d8c6a6", champagne: "#d9c3a0", pewter: "#8d8f93",
  rust: "#a4492b", forest: "#2f4a3a", oat: "#d9ccb4", ecru: "#efe7d6", navy: "#1f2a44", burgundy: "#6e1f2b", grey: "#a3a39f", sky: "#b9cde0",
  "olive stripe": "linear-gradient(90deg,#6b6a4a 0 50%,#e8e1cf 0)", taupe: "#9a8b7a", cognac: "#8a4f2a", tan: "#b07a4a", "grey croc": "#8a8c8e", slate: "#7d8590",
  black: "#1f1d1b", white: "#f8f6f1", "natural white": "#f3eee2", cream: "#efe4cc", ivory: "#f1e9d6", charcoal: "#3c3a37", sage: "#9fae93",
  oak: "#b98d5a", walnut: "#5d3f2a", beech: "#d6b48a", brass: "#b58d3d", gold: "#c9a23f", silver: "#b9bcc0", steel: "#8d949b", graphite: "#55575a",
  clear: "#e8eef0", indigo: "#2f3f73", sepia: "#7a4e2d", "burnt sienna": "#9a4a26", natural: "#c7a57a", primary: "conic-gradient(#c43a2b 0 33%, #e2b33b 0 66%, #2e5aa7 0)",
  assorted: "conic-gradient(#b5532f 0 25%, #3f7f7b 0 50%, #e2b33b 0 75%, #6a4c93 0)",
};
export const swatch = (name: string) => MAP[name.toLowerCase()] || "#d9cbb8";
export const inr = (n: number) => "₹" + n.toLocaleString("en-IN");
