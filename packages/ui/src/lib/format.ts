const dateFormat = new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' });

export const formatDateTime = (iso: string): string => dateFormat.format(new Date(iso));

export const formatMm = (mm: number): string => `${Math.round(mm).toLocaleString()} mm`;

export const formatMetres = (mm: number): string => `${(mm / 1000).toFixed(2)} m`;
