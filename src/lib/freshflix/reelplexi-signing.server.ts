// Reelplexi's serverless website signing: Ed25519 over METHOD\nPATH\nTIMESTAMP\nweb.signer.
// The private key is derived from a generated secret, so it never exists outside the server.
const PKCS8_PREFIX = [0x30, 0x2e, 0x02, 0x01, 0x00, 0x30, 0x05, 0x06, 0x03, 0x2b, 0x65, 0x70, 0x04, 0x22, 0x04, 0x20];
const SPKI_PREFIX = [0x30, 0x2a, 0x30, 0x05, 0x06, 0x03, 0x2b, 0x65, 0x70, 0x03, 0x21, 0x00];
const base64 = (bytes: Uint8Array) => btoa(String.fromCharCode(...bytes));

async function signingKey(extractable: boolean): Promise<CryptoKey | null> {
  const seed = process.env["REELPLEXI_SIGNING_SEED"];
  if (!seed || seed.length < 32) return null;
  const digest = new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(seed)));
  return crypto.subtle.importKey("pkcs8", new Uint8Array([...PKCS8_PREFIX, ...digest]), { name: "Ed25519" }, extractable, ["sign"]);
}

/** Returns null when signing is not set up; callers must then refuse to send the request. */
export async function reelplexiSignature(method: "GET" | "POST", pathname: string): Promise<Record<string, string> | null> {
  const key = await signingKey(false);
  if (!key) return null;
  const timestamp = Math.floor(Date.now() / 1000).toString();
  const payload = `${method}\n${pathname}\n${timestamp}\nweb.signer`;
  const signature = await crypto.subtle.sign({ name: "Ed25519" }, key, new TextEncoder().encode(payload));
  return { "X-Timestamp": timestamp, "X-Signature": base64(new Uint8Array(signature)) };
}

/** The public half, in the PEM form Reelplexi's key settings ask for. Safe to show. */
export async function reelplexiPublicKeyPem(): Promise<string | null> {
  const key = await signingKey(true);
  if (!key) return null;
  const jwk = await crypto.subtle.exportKey("jwk", key);
  if (!jwk.x) return null;
  const x = Uint8Array.from(atob(jwk.x.replace(/-/g, "+").replace(/_/g, "/")), c => c.charCodeAt(0));
  return `-----BEGIN PUBLIC KEY-----\n${base64(new Uint8Array([...SPKI_PREFIX, ...x]))}\n-----END PUBLIC KEY-----`;
}
