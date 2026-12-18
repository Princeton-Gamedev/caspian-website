import type { ReactNode } from 'react';

interface Props {
  href: string | null | undefined;
  children: ReactNode;
  className?: string;
  pendingLabel?: string;
}

/** External link that renders as a non-interactive "pending" label when the URL isn't set yet. */
export function SmartLink({ href, children, className = '', pendingLabel = 'Link pending' }: Props) {
  if (!href) {
    return (
      <span className={`${className} is-pending`} aria-disabled="true">
        {children}
        <span className="sr-only"> ({pendingLabel})</span>
        <span className="pending-mini" aria-hidden="true">{pendingLabel}</span>
      </span>
    );
  }
  const external = /^https?:\/\//.test(href);
  return (
    <a className={className} href={href} {...(external ? { target: '_blank', rel: 'noopener noreferrer' } : {})}>
      {children}
      {external && <span className="sr-only"> (opens in a new tab)</span>}
    </a>
  );
}
