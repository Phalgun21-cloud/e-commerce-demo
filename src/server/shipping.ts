// Mock shipping provider. Swap for Shiprocket/Delhivery behind the same shape.
export interface PinCheck {
  ok: boolean;
  serviceable: boolean;
  codAvailable: boolean;
  days: number;
  message: string;
}

const REMOTE = new Set(["194101", "744101", "796001", "795001"]);
const UNSERVICEABLE = new Set(["000000"]);

export function checkPin(pin: string): PinCheck {
  if (!/^[1-9][0-9]{5}$/.test(pin)) {
    return { ok: false, serviceable: false, codAvailable: false, days: 0, message: "Enter a valid 6-digit PIN code." };
  }
  if (UNSERVICEABLE.has(pin)) {
    return { ok: true, serviceable: false, codAvailable: false, days: 0, message: "Sorry, we do not deliver to this PIN code yet." };
  }
  const remote = REMOTE.has(pin);
  const first = Number(pin[0]);
  // crude zone estimate for the demo: metros/nearby 3-4 days, others 5-6, remote 8
  const days = remote ? 8 : first <= 4 ? 4 : 6;
  return {
    ok: true,
    serviceable: true,
    codAvailable: !remote,
    days,
    message: `Delivery in about ${days} working days${remote ? " (remote area, no COD)" : ""}. This is an estimate.`,
  };
}
