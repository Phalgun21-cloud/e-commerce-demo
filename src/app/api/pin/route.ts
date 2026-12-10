import { checkPin } from "@/server/shipping";
export async function GET(req: Request) {
  const pin = new URL(req.url).searchParams.get("pin") || "";
  return Response.json(checkPin(pin.trim()));
}
