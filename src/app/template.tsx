/** Rejoué à chaque navigation : la page entre en fondu. */
export default function Template({ children }: { children: React.ReactNode }) {
  return <div className="page-in">{children}</div>;
}
