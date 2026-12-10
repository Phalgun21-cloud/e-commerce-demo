"use client";
import dynamic from "next/dynamic";
import { useEffect, useState } from "react";
import { useCart } from "./CartProvider";

const CartDrawer = dynamic(() => import("./CartDrawer").then((m) => m.CartDrawer), { ssr: false });

/** Loads the drawer (and its animation code) the first time the bag opens, keeping it out of the initial bundle. */
export function CartDrawerLazy() {
  const { open } = useCart();
  const [wanted, setWanted] = useState(false);
  useEffect(() => { if (open) setWanted(true); }, [open]);
  return wanted ? <CartDrawer /> : null;
}
