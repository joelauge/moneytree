// Temporarily replace ton library import to avoid initialization issues
// import { fromNano as tonFromNano } from 'ton';

// Simple implementation of fromNano (1 TON = 1,000,000,000 nanoTON)
function fromNanoSimple(value: string | number): string {
  const nanoValue = BigInt(value);
  const tonValue = Number(nanoValue) / 1_000_000_000;
  return tonValue.toFixed(4);
}

export function fromNano(value: string | undefined): string {
  if (!value) return '0';
  try {
    // Use simple implementation instead of ton library
    const converted = fromNanoSimple(value);
    // Format to max 4 decimal places
    return (+converted).toFixed(4);
  } catch {
    return '0';
  }
} 