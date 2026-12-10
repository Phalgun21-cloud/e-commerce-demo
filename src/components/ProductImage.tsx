import Image from "next/image";
import { ProductArt } from "./ProductArt";
import type { ProductImage as Img } from "@/server/images";

/**
 * A product photo with a blur placeholder, or the original generated artwork when no photo exists.
 * Always fills its parent: give the parent a fixed aspect ratio so nothing shifts while loading.
 */
export function ProductImage({ images, index = 0, hue, kind, name, sizes, className = "", preload = false, view, decorative = false }: {
  images: Img[] | undefined; index?: number; hue: number; kind: string; name: string; sizes: string; className?: string; preload?: boolean; view?: number; decorative?: boolean;
}) {
  const img = images?.[index];
  if (!img) return <ProductArt hue={hue} kind={kind} view={view ?? index} label={decorative ? "" : name} className={`absolute inset-0 h-full w-full ${className}`} />;
  return (
    <Image src={img.src} alt={decorative ? "" : img.alt || name} fill sizes={sizes} preload={preload} quality={75}
      placeholder={img.blur ? "blur" : "empty"} blurDataURL={img.blur} draggable={false} className={`object-cover ${className}`} />
  );
}
