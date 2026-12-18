/** Visible marker for content that still needs real club information. */
export function Pending({ children = 'Needs real info' }: { children?: React.ReactNode }) {
  return <span className="pending">{children}</span>;
}
