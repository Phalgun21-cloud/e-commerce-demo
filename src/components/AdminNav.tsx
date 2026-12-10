"use client";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useMemo, useRef, useState } from "react";
import { BarChart3, Boxes, ChevronsLeft, ClipboardList, Columns3, Command, MessageSquare, Menu, Package, Plus, Search, Settings, Store, Tag, Users, X, CheckCircle2, AlertCircle, Layers, Mail, LayoutTemplate } from "lucide-react";
import { useDialog } from "./useDialog";

const ITEMS = [
  { href: "/admin", label: "Overview", icon: BarChart3, roles: ["admin", "staff"] },
  { href: "/admin/orders", label: "Orders", icon: ClipboardList, roles: ["admin", "staff"] },
  { href: "/admin/orders/board", label: "Fulfilment board", icon: Columns3, roles: ["admin", "staff"] },
  { href: "/admin/products", label: "Products", icon: Package, roles: ["admin"] },
  { href: "/admin/collections", label: "Collections", icon: Layers, roles: ["admin"] },
  { href: "/admin/inventory", label: "Inventory", icon: Boxes, roles: ["admin", "staff"] },
  { href: "/admin/customers", label: "Customers", icon: Users, roles: ["admin"] },
  { href: "/admin/coupons", label: "Coupons", icon: Tag, roles: ["admin"] },
  { href: "/admin/newsletter", label: "Newsletter", icon: Mail, roles: ["admin"] },
  { href: "/admin/content", label: "Content", icon: LayoutTemplate, roles: ["admin"] },
  { href: "/admin/enquiries", label: "Enquiries", icon: MessageSquare, roles: ["admin", "staff"] },
  { href: "/admin/settings", label: "Settings", icon: Settings, roles: ["admin"] },
];
const isOn = (path: string, href: string) => href === "/admin" ? path === href : href === "/admin/orders" ? path.startsWith(href) && !path.startsWith("/admin/orders/board") : path.startsWith(href);

export function AdminNav({ role, collapsed = false, onNavigate }: { role: string; collapsed?: boolean; onNavigate?: () => void }) {
  const path = usePathname();
  return (
    <nav aria-label="Admin" className="flex flex-col gap-0.5">
      {ITEMS.filter((i) => i.roles.includes(role)).map(({ href, label, icon: I }) => {
        const on = isOn(path, href);
        return (
          <Link key={href} href={href} onClick={onNavigate} aria-current={on ? "page" : undefined} title={collapsed ? label : undefined}
            className={`group relative flex min-h-10 items-center gap-3 rounded-sm px-3 py-2 text-sm transition-colors ${on ? "bg-white/10 text-white" : "text-white/65 hover:bg-white/5 hover:text-white"}`}>
            <span aria-hidden="true" className={`absolute left-0 top-1/2 h-5 w-0.5 -translate-y-1/2 rounded-full bg-[#e08a66] transition-opacity ${on ? "opacity-100" : "opacity-0"}`} />
            <I size={17} className="shrink-0" /> <span className={collapsed ? "sr-only" : ""}>{label}</span>
          </Link>
        );
      })}
    </nav>
  );
}

/** Toasts for server-action results passed as ?ok= / ?err= (one element, so the text appears exactly once). */
function Toast() {
  const sp = useSearchParams();
  const router = useRouter();
  const path = usePathname();
  const ok = sp.get("ok"), err = sp.get("err");
  const key = ok || err;
  // Dismissing removes ok/err from the URL, so a repeated message shows again and a refresh does not replay it.
  const clear = () => {
    const q = new URLSearchParams(sp.toString()); q.delete("ok"); q.delete("err");
    router.replace(q.size ? `${path}?${q}` : path, { scroll: false });
  };
  useEffect(() => { if (!ok) return; const t = setTimeout(clear, 6000); return () => clearTimeout(t); }); // eslint-disable-line react-hooks/exhaustive-deps
  if (!key) return null;
  return (
    <div role={err ? "alert" : "status"} className={`fade-up fixed bottom-20 right-4 z-[60] flex max-w-sm items-start gap-3 rounded-md border bg-white p-3 pr-2 text-sm shadow-lift lg:bottom-6 lg:right-6 ${err ? "border-rose-200 text-rose-900" : "border-emerald-200 text-emerald-900"}`}>
      {err ? <AlertCircle size={18} className="mt-0.5 shrink-0" /> : <CheckCircle2 size={18} className="mt-0.5 shrink-0" />}
      <p className="flex-1">{key}</p>
      <button onClick={clear} aria-label="Dismiss" className="flex h-7 w-7 shrink-0 items-center justify-center rounded-sm hover:bg-black/5"><X size={14} /></button>
    </div>
  );
}

/** Ctrl/Cmd+K palette to jump between admin pages and actions. "/" focuses the page search field. */
function Palette({ role, open, setOpen }: { role: string; open: boolean; setOpen: (v: boolean) => void }) {
  const router = useRouter();
  const ref = useRef<HTMLDivElement>(null);
  const [q, setQ] = useState("");
  const [sel, setSel] = useState(0);
  useDialog(ref, open, () => setOpen(false));
  const cmds = useMemo(() => [
    ...ITEMS.filter((i) => i.roles.includes(role)).map((i) => ({ label: `Go to ${i.label}`, href: i.href, icon: i.icon })),
    { label: "Pending orders", href: "/admin/orders?status=pending", icon: ClipboardList },
    ...(role === "admin" ? [{ label: "Add a product", href: "/admin/products/new", icon: Plus }] : []),
    { label: "View storefront", href: "/", icon: Store },
  ], [role]);
  const looksLikeOrder = /^ak-|^\d{3,}/i.test(q.trim());
  const list = [
    ...(q.trim() ? [{ label: `Search orders for “${q.trim()}”`, href: `/admin/orders?q=${encodeURIComponent(q.trim())}`, icon: Search }] : []),
    ...cmds.filter((c) => c.label.toLowerCase().includes(q.toLowerCase())),
  ];
  if (looksLikeOrder) list.sort((a) => (a.icon === Search ? -1 : 1));
  useEffect(() => { setSel(0); }, [q]);
  useEffect(() => { if (!open) setQ(""); }, [open]);
  if (!open) return null;
  const go = (href: string) => { setOpen(false); router.push(href); };
  return (
    <div className="fixed inset-0 z-[70] flex items-start justify-center bg-black/30 p-4 pt-[12vh]" onClick={() => setOpen(false)}>
      <div ref={ref} role="dialog" aria-modal="true" aria-label="Command palette" className="fade-up w-full max-w-lg overflow-hidden rounded-md bg-white shadow-lift" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center gap-2 border-b border-line px-3"><Search size={16} className="text-muted" />
          <input data-autofocus value={q} onChange={(e) => setQ(e.target.value)} aria-label="Type a command or order number" placeholder="Jump to… or type an order number" className="h-12 flex-1 bg-transparent text-sm outline-none"
            role="combobox" aria-expanded="true" aria-controls="palette-list" aria-activedescendant={`cmd-${sel}`}
            onKeyDown={(e) => { if (e.key === "ArrowDown") { e.preventDefault(); setSel((s) => Math.min(list.length - 1, s + 1)); } if (e.key === "ArrowUp") { e.preventDefault(); setSel((s) => Math.max(0, s - 1)); } if (e.key === "Enter" && list[sel]) go(list[sel].href); }} />
          <kbd className="rounded-xs border border-line px-1.5 text-[10px] text-muted">Esc</kbd>
        </div>
        <ul id="palette-list" role="listbox" className="max-h-80 overflow-y-auto p-1.5">
          {list.map((c, i) => { const I = c.icon; return (
            <li key={c.label} id={`cmd-${i}`} role="option" aria-selected={i === sel}>
              <button onMouseEnter={() => setSel(i)} onClick={() => go(c.href)} className={`flex w-full items-center gap-3 rounded-sm px-3 py-2.5 text-left text-sm ${i === sel ? "bg-linen" : ""}`}><I size={16} className="text-muted" />{c.label}</button>
            </li>); })}
          {!list.length && <li className="px-3 py-6 text-center text-sm text-muted">No matches.</li>}
        </ul>
      </div>
    </div>
  );
}

export function AdminShell({ role, name, children, logout }: { role: string; name: string; children: React.ReactNode; logout: React.ReactNode }) {
  const [collapsed, setCollapsed] = useState(false);
  const [drawer, setDrawer] = useState(false);
  const [palette, setPalette] = useState(false);
  const drawerRef = useRef<HTMLDivElement>(null);
  const path = usePathname();
  useDialog(drawerRef, drawer, () => setDrawer(false));
  useEffect(() => { try { setCollapsed(localStorage.getItem("ak_admin_nav") === "1"); } catch { /* ignore */ } }, []);
  useEffect(() => { setDrawer(false); }, [path]);
  useEffect(() => {
    const on = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") { e.preventDefault(); setPalette((p) => !p); return; }
      const t = e.target as HTMLElement;
      if (e.key === "/" && !/input|textarea|select/i.test(t.tagName) && !t.isContentEditable) {
        const f = document.querySelector<HTMLInputElement>("main input[type=search], main input#q");
        if (f) { e.preventDefault(); f.focus(); f.select(); }
      }
    };
    window.addEventListener("keydown", on);
    return () => window.removeEventListener("keydown", on);
  }, []);
  const toggle = () => setCollapsed((c) => { try { localStorage.setItem("ak_admin_nav", c ? "0" : "1"); } catch { /* ignore */ } return !c; });

  const brandRow = (
    <div className="flex items-center justify-between px-3 py-3">
      <p className={`text-sm font-semibold tracking-[0.18em] ${collapsed ? "sr-only" : ""}`}>CHECKOUT</p>
      <button onClick={toggle} className="hidden h-8 w-8 items-center justify-center rounded-sm text-white/60 hover:bg-white/10 hover:text-white lg:flex" aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"} aria-expanded={!collapsed}>
        <ChevronsLeft size={16} className={`transition-transform ${collapsed ? "rotate-180" : ""}`} />
      </button>
    </div>
  );
  return (
    <div className={`admin min-h-screen bg-[#f6f5f2] lg:grid ${collapsed ? "lg:grid-cols-[68px_1fr]" : "lg:grid-cols-[232px_1fr]"} transition-[grid-template-columns] duration-300`}>
      <aside className="no-print hidden bg-night text-white lg:sticky lg:top-0 lg:flex lg:h-screen lg:flex-col lg:p-3">
        {brandRow}
        <button onClick={() => setPalette(true)} className={`mx-1 mb-3 flex h-9 items-center gap-2 rounded-sm border border-white/10 px-2.5 text-xs text-white/60 hover:border-white/25 hover:text-white ${collapsed ? "justify-center" : ""}`} aria-label={collapsed ? "Jump to… open command palette (Ctrl K)" : undefined} aria-keyshortcuts="Control+K">
          <Command size={14} />{!collapsed && <><span className="flex-1 text-left">Jump to…</span><kbd className="text-[10px]">Ctrl K</kbd></>}
        </button>
        <div className="flex-1 overflow-y-auto"><AdminNav role={role} collapsed={collapsed} /></div>
        <div className={`border-t border-white/10 px-3 pt-4 text-xs text-white/60 ${collapsed ? "sr-only" : ""}`}>
          <p className="truncate">{name} · {role}</p>
          {logout}
          <Link href="/" className="mt-2 block underline">View storefront</Link>
        </div>
      </aside>

      {/* Mobile top bar + drawer */}
      <div className="no-print sticky top-0 z-40 flex h-14 items-center justify-between bg-night px-2 text-white lg:hidden">
        <button onClick={() => setDrawer(true)} className="flex h-11 w-11 items-center justify-center" aria-label="Open admin menu" aria-expanded={drawer}><Menu size={20} /></button>
        <p className="text-sm font-semibold tracking-[0.18em]">CHECKOUT</p>
        <button onClick={() => setPalette(true)} className="flex h-11 w-11 items-center justify-center" aria-label="Open command palette"><Search size={18} /></button>
      </div>
      {drawer && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div className="absolute inset-0 bg-black/40" onClick={() => setDrawer(false)} />
          <div ref={drawerRef} role="dialog" aria-modal="true" aria-label="Admin menu" className="fade-up absolute inset-y-0 left-0 flex w-72 flex-col bg-night p-3 text-white shadow-lift">
            <div className="flex items-center justify-between px-3 py-2"><p className="text-sm font-semibold tracking-[0.18em]">CHECKOUT</p><button onClick={() => setDrawer(false)} aria-label="Close admin menu" className="flex h-11 w-11 items-center justify-center"><X size={20} /></button></div>
            <div className="flex-1 overflow-y-auto"><AdminNav role={role} onNavigate={() => setDrawer(false)} /></div>
            <div className="border-t border-white/10 px-3 pt-4 text-xs text-white/60"><p className="truncate">{name} · {role}</p>{logout}<Link href="/" className="mt-2 block underline">View storefront</Link></div>
          </div>
        </div>
      )}
      <div className="min-w-0 p-4 pb-24 sm:p-6 lg:p-8">{children}</div>
      {/* Mobile bottom navigation for the most-used screens */}
      <nav aria-label="Quick admin navigation" className="no-print fixed inset-x-0 bottom-0 z-40 grid grid-cols-4 border-t border-line bg-white lg:hidden">
        {ITEMS.filter((i) => i.roles.includes(role) && ["/admin", "/admin/orders", "/admin/orders/board", "/admin/inventory"].includes(i.href)).map(({ href, label, icon: I }) => (
          <Link key={href} href={href} aria-current={isOn(path, href) ? "page" : undefined} className="flex min-h-14 flex-col items-center justify-center gap-0.5 text-[10px] text-muted aria-[current=page]:text-ink">
            <I size={18} />{label === "Fulfilment board" ? "Board" : label}
          </Link>
        ))}
      </nav>
      <Palette role={role} open={palette} setOpen={setPalette} />
      <Suspense><Toast /></Suspense>
    </div>
  );
}
