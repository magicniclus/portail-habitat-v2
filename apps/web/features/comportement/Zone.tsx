import type { ReactNode } from 'react';

/** Section mesurée (temps de lecture, dernière section vue avant la sortie). */
export function Zone({
  id,
  children,
  className,
}: {
  id: string;
  children: ReactNode;
  /** Ex. `max-md:hidden` : section réservée à l'ordinateur. */
  className?: string;
}) {
  return (
    <div data-ph-section={id} className={className}>
      {children}
    </div>
  );
}
