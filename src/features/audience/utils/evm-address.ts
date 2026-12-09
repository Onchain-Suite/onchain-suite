/**
 * EVM address checks for the Add contract form: format, and the EIP-55
 * checksum when the address is mixed case. A small keccak-256 lives here so
 * the browser bundle does not take a crypto library for one 20-byte hash.
 */

const W = (hex: string) => BigInt(hex);
const MASK = W("0xffffffffffffffff");
const SIXTY_FOUR = BigInt(64);
const EIGHT = BigInt(8);
const BYTE = BigInt(0xff);
const ZERO = BigInt(0);

const ROUND_CONSTANTS = [
  "0x0000000000000001",
  "0x0000000000008082",
  "0x800000000000808a",
  "0x8000000080008000",
  "0x000000000000808b",
  "0x0000000080000001",
  "0x8000000080008081",
  "0x8000000000008009",
  "0x000000000000008a",
  "0x0000000000000088",
  "0x0000000080008009",
  "0x000000008000000a",
  "0x000000008000808b",
  "0x800000000000008b",
  "0x8000000000008089",
  "0x8000000000008003",
  "0x8000000000008002",
  "0x8000000000000080",
  "0x000000000000800a",
  "0x800000008000000a",
  "0x8000000080008081",
  "0x8000000000008080",
  "0x0000000080000001",
  "0x8000000080008008",
].map(W);

/** Rotation offsets, indexed by x + 5y. */
const ROTATIONS = [
  0, 1, 62, 28, 27, 36, 44, 6, 55, 20, 3, 10, 43, 25, 39, 41, 45, 15, 21, 8, 18,
  2, 61, 56, 14,
].map((n) => BigInt(n));

const rotl = (x: bigint, n: bigint) =>
  n === ZERO ? x : ((x << n) | (x >> (SIXTY_FOUR - n))) & MASK;

function keccakF(s: bigint[]) {
  const c: bigint[] = new Array(5);
  const b: bigint[] = new Array(25);
  for (let round = 0; round < 24; round += 1) {
    for (let x = 0; x < 5; x += 1) {
      c[x] = s[x] ^ s[x + 5] ^ s[x + 10] ^ s[x + 15] ^ s[x + 20];
    }
    for (let x = 0; x < 5; x += 1) {
      const d = c[(x + 4) % 5] ^ rotl(c[(x + 1) % 5], BigInt(1));
      for (let y = 0; y < 25; y += 5) s[x + y] ^= d;
    }
    for (let x = 0; x < 5; x += 1) {
      for (let y = 0; y < 5; y += 1) {
        b[y + 5 * ((2 * x + 3 * y) % 5)] = rotl(
          s[x + 5 * y],
          ROTATIONS[x + 5 * y]
        );
      }
    }
    for (let y = 0; y < 25; y += 5) {
      for (let x = 0; x < 5; x += 1) {
        s[x + y] =
          (b[x + y] ^ (~b[((x + 1) % 5) + y] & b[((x + 2) % 5) + y])) & MASK;
      }
    }
    s[0] ^= ROUND_CONSTANTS[round];
  }
}

/** keccak-256 (the Ethereum one, not SHA3-256) of bytes, as lowercase hex. */
export function keccak256Hex(input: Uint8Array): string {
  const rate = 136;
  const padded = new Uint8Array(Math.ceil((input.length + 1) / rate) * rate);
  padded.set(input);
  padded[input.length] ^= 0x01;
  padded[padded.length - 1] ^= 0x80;

  const state: bigint[] = new Array(25).fill(ZERO);
  for (let offset = 0; offset < padded.length; offset += rate) {
    for (let lane = 0; lane < rate / 8; lane += 1) {
      let value = ZERO;
      for (let i = 7; i >= 0; i -= 1) {
        value = (value << EIGHT) | BigInt(padded[offset + lane * 8 + i]);
      }
      state[lane] ^= value;
    }
    keccakF(state);
  }

  let out = "";
  for (let lane = 0; lane < 4; lane += 1) {
    let value = state[lane];
    for (let i = 0; i < 8; i += 1) {
      out += Number(value & BYTE)
        .toString(16)
        .padStart(2, "0");
      value >>= EIGHT;
    }
  }
  return out;
}

const HEX_ADDRESS = /^0x[0-9a-fA-F]{40}$/;

/** The EIP-55 checksummed form of a well-formed address. */
export function toChecksumAddress(address: string): string {
  const lower = address.slice(2).toLowerCase();
  const hash = keccak256Hex(new TextEncoder().encode(lower));
  let out = "0x";
  for (let i = 0; i < 40; i += 1) {
    out +=
      Number.parseInt(hash[i], 16) >= 8 ? lower[i].toUpperCase() : lower[i];
  }
  return out;
}

export type EvmAddressCheck =
  | { ok: true; address: string }
  | { ok: false; reason: "empty" | "format" | "checksum" };

/**
 * Read a typed or pasted address. All-lowercase and all-uppercase carry no
 * checksum and are accepted; mixed case must match EIP-55, because a wrong
 * letter there is a typo the checksum exists to catch.
 */
export function checkEvmAddress(raw: string): EvmAddressCheck {
  const value = raw.trim();
  if (!value) return { ok: false, reason: "empty" };
  if (!HEX_ADDRESS.test(value)) return { ok: false, reason: "format" };
  const body = value.slice(2);
  const checksummed = toChecksumAddress(value);
  const unchecked = body === body.toLowerCase() || body === body.toUpperCase();
  if (!unchecked && checksummed !== value)
    return { ok: false, reason: "checksum" };
  return { ok: true, address: checksummed };
}
