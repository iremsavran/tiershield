import { Buffer } from 'buffer';

const g = globalThis as unknown as {
  Buffer?: typeof Buffer;
  global?: typeof globalThis;
  process?: { env: Record<string, string> };
};

if (!g.global) {
  g.global = globalThis;
}
if (!g.Buffer) {
  g.Buffer = Buffer;
}
if (!g.process) {
  g.process = { env: {} };
}
