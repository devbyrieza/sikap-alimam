import { createHmac, timingSafeEqual } from "crypto";

const getSecret = () =>
  process.env.NEXTAUTH_SECRET ||
  process.env.DOC_SEAL_SECRET ||
  "sikap-biodata-link-fallback-secret";

export function createBiodataToken(santriId: string): string {
  return createHmac("sha256", getSecret())
    .update(`biodata-santri:${santriId}`)
    .digest("base64url");
}

export function verifyBiodataToken(santriId: string, token: string): boolean {
  if (!santriId || !token) return false;
  const expected = Buffer.from(createBiodataToken(santriId));
  const given = Buffer.from(token);
  return expected.length === given.length && timingSafeEqual(expected, given);
}
