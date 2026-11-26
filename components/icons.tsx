/* Drawn icons, one stroke and size, used where text characters stood in before. */
const base = { viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 1.75, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const, 'aria-hidden': true };

export const IconX = ({ size = 16 }: { size?: number }) => <svg {...base} width={size} height={size}><path d="M6 6l12 12M18 6L6 18" /></svg>;
export const IconChevronLeft = ({ size = 16 }: { size?: number }) => <svg {...base} width={size} height={size}><path d="M15 6l-6 6 6 6" /></svg>;
export const IconChevronRight = ({ size = 16 }: { size?: number }) => <svg {...base} width={size} height={size}><path d="M9 6l6 6-6 6" /></svg>;
