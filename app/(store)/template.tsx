/** Re-mounts on navigation, giving every page the same gentle entrance. */
export default function PageTransition({ children }: { children: React.ReactNode }) {
  return <div className="page-enter">{children}</div>;
}
