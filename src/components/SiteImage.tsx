import Image from "next/image";
import { asset } from "@/lib/assets";

/** Static site photo (hero, editorial, gallery...) with its generated blur placeholder. Fills a sized parent. */
export function SiteImage({ src, alt, sizes, className = "", preload = false }: { src: string; alt: string; sizes: string; className?: string; preload?: boolean }) {
  const m = asset(src);
  return <Image src={src} alt={alt} fill sizes={sizes} preload={preload} quality={75} placeholder={m ? "blur" : "empty"} blurDataURL={m?.b} draggable={false} className={`object-cover ${className}`} />;
}
