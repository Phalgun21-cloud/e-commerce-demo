import meta from "../generated/images.json" with { type: "json" };

export type AssetMeta = { w: number; h: number; b: string };
const META = meta as Record<string, AssetMeta>;
/** Width, height and tiny blur placeholder for a file produced by scripts/images.mjs. */
export const asset = (src: string): AssetMeta | undefined => META[src];
