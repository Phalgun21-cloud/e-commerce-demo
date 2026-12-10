import { requireStaff } from "@/server/auth";
import { getSettings } from "@/server/settings";
import { isGatewayLive } from "@/server/payments";
import { Card } from "@/components/AdminBits";
import { saveSettingsAction } from "../actions";

export const metadata = { title: "Settings" };

export default async function Settings({ searchParams }: { searchParams: Promise<{ ok?: string; err?: string }> }) {
  await requireStaff(["admin"]);
  const { ok, err } = await searchParams;
  const s = await getSettings();
  const f = (id: string, label: string, type = "text") => (<div><label className="label" htmlFor={id}>{label}</label><input id={id} name={id} type={type} defaultValue={s[id]} className="field" /></div>);
  return (
    <form action={saveSettingsAction} className="max-w-3xl space-y-4">
      <h1 className="text-2xl">Store settings</h1>
      
      
      <Card title="Store information"><div className="grid gap-4 md:grid-cols-2">{f("store_name", "Store name")}{f("contact_email", "Contact email", "email")}{f("contact_phone", "Contact phone")}{f("whatsapp_number", "WhatsApp number (with country code)")}{f("instagram_url", "Instagram link")}{f("gstin", "GSTIN (optional)")}</div></Card>
      <Card title="Shipping"><div className="grid gap-4 md:grid-cols-2">{f("free_shipping_above", "Free shipping above (₹)", "number")}{f("flat_shipping", "Flat shipping charge (₹)", "number")}</div></Card>
      <Card title="Payments">
        <div className="grid gap-4 md:grid-cols-2">{f("cod_fee", "COD fee (₹)", "number")}{f("cod_max_order", "COD maximum order (₹)", "number")}</div>
        <div className="mt-4 flex flex-col gap-2 text-sm"><label className="flex items-center gap-2"><input type="checkbox" name="online_enabled" defaultChecked={s.online_enabled === "1"} /> Accept online payments</label><label className="flex items-center gap-2"><input type="checkbox" name="cod_enabled" defaultChecked={s.cod_enabled === "1"} /> Accept cash on delivery</label></div>
        <p className="mt-4 border border-line bg-linen p-3 text-sm">Razorpay: <strong>{isGatewayLive() ? "keys configured" : "not configured, using the simulated demo gateway"}</strong>. Secret keys are set only as server environment variables and are never shown here.</p>
      </Card>
      <button className="btn btn-dark">Save settings</button>
    </form>
  );
}
