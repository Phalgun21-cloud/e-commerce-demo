import type { Metadata } from "next";
import { ProductListing } from "@/components/ProductListing";

export const metadata: Metadata = { title: "Search", robots: { index: false } };
type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

export default async function Search({ searchParams }: Props) {
  const sp = await searchParams;
  const q = (Array.isArray(sp.q) ? sp.q[0] : sp.q) || "";
  return <ProductListing path="/search" sp={sp} title={q ? `Results for “${q}”` : "Search"} intro={q ? undefined : "Use the search icon above to find sarees, lehengas, dresses and more."} />;
}
