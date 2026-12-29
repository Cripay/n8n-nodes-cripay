import { createHmac, timingSafeEqual } from 'crypto';

/** How far from now a signed event may be, in seconds: older ones are copies. */
export const TOLERANCE_SECONDS = 300;

/**
 * Whether Cripay sent these exact bytes. `X-CryptoPay-Signature` is `v1=<hex>`, the HMAC-SHA256 of `timestamp.body` with
 * the endpoint's secret; while a secret is being replaced it carries two, separated by a comma.
 */
export function isFromCripay(input: {
	body: Buffer | string;
	signature: unknown;
	timestamp: unknown;
	secret: string;
	now?: number;
}): boolean {
	const { body, signature, timestamp, secret } = input;
	if (!secret || typeof signature !== 'string' || typeof timestamp !== 'string') return false;
	if (!/^\d{1,12}$/.test(timestamp)) return false;
	const now = input.now ?? Math.floor(Date.now() / 1000);
	if (Math.abs(now - Number(timestamp)) > TOLERANCE_SECONDS) return false;
	const expected = createHmac('sha256', secret).update(`${timestamp}.`).update(body).digest();
	return signature.split(',').some((part) => {
		const hex = /^v1=([0-9a-f]{64})$/i.exec(part.trim())?.[1];
		return hex !== undefined && timingSafeEqual(Buffer.from(hex, 'hex'), expected);
	});
}
