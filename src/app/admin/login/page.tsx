import type { Metadata } from "next";
import { LoginForm } from "@/components/AuthForms";

export const metadata: Metadata = { title: "Admin sign in", robots: { index: false } };

export default function AdminLogin() {
  return (
    <div className="admin flex min-h-screen items-center justify-center bg-[#f6f5f2] p-4">
      <div className="w-full max-w-sm border border-line bg-white p-8">
        <p className="text-xs font-medium uppercase tracking-[0.2em] text-muted">Checkout Clothing Store</p>
        <h1 className="mt-1 mb-6 text-2xl">Dashboard sign in</h1>
        <LoginForm admin />
      </div>
    </div>
  );
}
