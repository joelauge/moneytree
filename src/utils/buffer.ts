import { Buffer } from 'buffer';

// Add Buffer to window object
if (typeof window !== 'undefined') {
  (window as any).Buffer = Buffer;
} 