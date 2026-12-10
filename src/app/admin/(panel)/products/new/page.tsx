import { requireStaff } from "@/server/auth";
import { categories, collections } from "@/server/catalog";
import { ProductForm } from "../../ProductForm";

export const metadata = { title: "New product" };

export default async function NewProduct({ searchParams }: { searchParams: Promise<{ err?: string }> }) {
  await requireStaff(["admin"]);
  const { err } = await searchParams;
  return (<div className="max-w-4xl space-y-4"><h1 className="text-2xl">Add product</h1><ProductForm p={{}} cats={await categories()} cols={await collections()} /></div>);
}
