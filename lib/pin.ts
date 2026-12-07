export async function hashPin(pin: string, salt: string): Promise<string> {
  const bytes = new TextEncoder().encode(`symbolcomm.v1:${salt}:${pin}`);
  const digest = await crypto.subtle.digest("SHA-256", bytes);
  return [...new Uint8Array(digest)].map((value) => value.toString(16).padStart(2, "0")).join("");
}

export function randomSalt(): string {
  const bytes = new Uint8Array(16);
  crypto.getRandomValues(bytes);
  return [...bytes].map((value) => value.toString(16).padStart(2, "0")).join("");
}

export function pinsMatch(left: string, right: string): boolean {
  if (left.length !== right.length) return false;
  let diff = 0;
  for (let index = 0; index < left.length; index += 1) {
    diff |= left.charCodeAt(index) ^ right.charCodeAt(index);
  }
  return diff === 0;
}

export function makeGate(): { left: number; right: number } {
  const left = 6 + Math.floor(Math.random() * 6);
  const right = 4 + Math.floor(Math.random() * 7);
  return { left, right };
}
