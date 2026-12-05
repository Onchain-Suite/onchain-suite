const ALPHABET = "123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz";

/**
 * Byte length of a base58 string once decoded (Bitcoin alphabet), or null when
 * it contains a character outside the alphabet. A leading "1" is a zero byte.
 * No dependency: schoolbook base conversion on a little-endian byte array.
 */
export const base58DecodedLength = (value: string): number | null => {
  const bytes: number[] = [];
  for (const char of value) {
    let carry = ALPHABET.indexOf(char);
    if (carry === -1) return null;
    for (let i = 0; i < bytes.length; i += 1) {
      carry += bytes[i] * 58;
      bytes[i] = carry & 0xff;
      carry >>= 8;
    }
    while (carry > 0) {
      bytes.push(carry & 0xff);
      carry >>= 8;
    }
  }
  let leadingZeros = 0;
  while (leadingZeros < value.length && value[leadingZeros] === "1") {
    leadingZeros += 1;
  }
  return bytes.length + leadingZeros;
};
