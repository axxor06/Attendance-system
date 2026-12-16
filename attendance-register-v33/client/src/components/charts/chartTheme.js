// Shared, theme-aware chart styling. Colours are CSS variables, so both themes work without a re-render.
export const TOOLTIP_STYLE = {
  borderRadius: 10,
  border: '1px solid var(--color-line)',
  background: 'var(--color-surface)',
  color: 'var(--color-ink)',
  fontSize: 12,
  fontFamily: 'var(--font-sans)',
  boxShadow: 'var(--shadow-md)',
  padding: '8px 10px',
};
export const TICK = { fontSize: 11, fill: 'var(--color-slate)', fontFamily: 'var(--font-sans)' };
export const MONO_TICK = { fontSize: 11, fill: 'var(--color-ink-light)', fontFamily: 'var(--font-mono)' };
export const GRID = { stroke: 'var(--color-ink)', strokeOpacity: 0.07 };
