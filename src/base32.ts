/* eslint-disable @typescript-eslint/no-non-null-assertion */
import type { ByteArray } from './util.ts'

const decoder = new TextDecoder()

const base32Alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567'
const base32Pairs = Array.from({ length: 1024 }, (_, i) => base32Alphabet[i >> 5]! + base32Alphabet[i & 31]!)
const base32PairCodes = new Uint16Array(new TextEncoder().encode(base32Pairs.join('')).buffer)
const base32Group = (a: number, b: number, c: number, d: number, e: number) =>
  base32Pairs[(a << 2) | (b >> 6)]! + base32Pairs[((b & 63) << 4) | (c >> 4)]! + base32Pairs[((c & 15) << 6) | (d >> 2)]! + base32Pairs[((d & 3) << 8) | e]!

// index: (charCode0 << 7) | charCode1, value: the 10 bits of the 2 characters. an index < 128 gives the 5 bits of 1 character
const base32Values = new Uint16Array(1 << 14)
for (let i = 0; i < 32; i++) base32Values[base32Alphabet.charCodeAt(i)] = base32Values[base32Alphabet.charCodeAt(i) | 0x20] = i
for (let i = 128; i < 1 << 14; i++) base32Values[i] = (base32Values[i >> 7]! << 5) | base32Values[i & 127]!

// RFC 4648 base32, with padding
export const arr2base32 = (data: ByteArray): string => {
  const len = data.length
  const full = len - (len % 5)
  let out = ''
  let i = 0
  if (len > 128) {
    const codes = new Uint16Array(full / 5 * 4)
    for (let j = 0; i < full; i += 5) {
      codes[j++] = base32PairCodes[(data[i]! << 2) | (data[i + 1]! >> 6)]!
      codes[j++] = base32PairCodes[((data[i + 1]! & 63) << 4) | (data[i + 2]! >> 4)]!
      codes[j++] = base32PairCodes[((data[i + 2]! & 15) << 6) | (data[i + 3]! >> 2)]!
      codes[j++] = base32PairCodes[((data[i + 3]! & 3) << 8) | data[i + 4]!]!
    }
    out = decoder.decode(codes)
  }
  for (; i < full; i += 5) out += base32Group(data[i]!, data[i + 1]!, data[i + 2]!, data[i + 3]!, data[i + 4]!)
  if (full === len) return out
  // encode the last 1-4 bytes as a zero filled group, then replace the characters that only contain the zero fill with padding
  const chars = Math.ceil((len - full) * 8 / 5)
  return out + base32Group(data[i]!, data[i + 1] ?? 0, data[i + 2] ?? 0, data[i + 3] ?? 0, 0).slice(0, chars) + '======'.slice(chars - 2)
}

// RFC 4648 base32, case insensitive, padding is optional
export const base322arr = (str: string) => {
  let len = str.length
  while (str[len - 1] === '=') len--
  const out = new Uint8Array((len * 5) >>> 3)
  const full = len & ~7
  let i = 0
  let j = 0
  while (i < full) {
    const p0 = base32Values[(str.charCodeAt(i++) << 7) | str.charCodeAt(i++)]!
    const p1 = base32Values[(str.charCodeAt(i++) << 7) | str.charCodeAt(i++)]!
    const p2 = base32Values[(str.charCodeAt(i++) << 7) | str.charCodeAt(i++)]!
    const p3 = base32Values[(str.charCodeAt(i++) << 7) | str.charCodeAt(i++)]!
    out[j++] = p0 >> 2
    out[j++] = (p0 << 6) | (p1 >> 4)
    out[j++] = (p1 << 4) | (p2 >> 6)
    out[j++] = (p2 << 2) | (p3 >> 8)
    out[j++] = p3
  }

  let bits = 0
  let value = 0
  while (i < len) {
    value = (value << 5) | base32Values[str.charCodeAt(i++)]!
    bits += 5
    if (bits >= 8) out[j++] = value >> (bits -= 8)
  }
  return out
}
