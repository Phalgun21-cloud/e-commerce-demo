/** Short fade/rise between storefront routes (templates re-mount on navigation). CSS only; reduced motion removes the rise. */
export default function Template({ children }: { children: React.ReactNode }) {
  return <div className="page-in">{children}</div>;
}
