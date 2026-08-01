"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";

type LabId = "sha256" | "aes" | "chacha" | "dh" | "rsa" | "ecdsa" | "gpg" | "tls" | "bitcoin" | "caesar";
type Depth = "concept" | "mechanics" | "trace";

type Lab = {
  id: LabId;
  number: string;
  label: string;
  family: string;
  accent: string;
};

const labs: Lab[] = [
  { id: "sha256", number: "01", label: "SHA-256", family: "Hashing", accent: "lime" },
  { id: "aes", number: "02", label: "AES-256", family: "Symmetric", accent: "cyan" },
  { id: "chacha", number: "03", label: "ChaCha20", family: "Stream cipher", accent: "blue" },
  { id: "dh", number: "04", label: "Diffie–Hellman", family: "Key exchange", accent: "violet" },
  { id: "rsa", number: "05", label: "RSA", family: "Signatures", accent: "pink" },
  { id: "ecdsa", number: "06", label: "ECDSA", family: "Elliptic curves", accent: "lime" },
  { id: "gpg", number: "07", label: "GPG", family: "Workflow", accent: "orange" },
  { id: "tls", number: "08", label: "TLS 1.3", family: "Secure channel", accent: "cyan" },
  { id: "bitcoin", number: "09", label: "Bitcoin", family: "Proof of work", accent: "bitcoin" },
  { id: "caesar", number: "10", label: "Classic ciphers", family: "Foundations", accent: "blue" },
];

const shaStages = [
  { key: "input", label: "INPUT", caption: "UTF-8 text" },
  { key: "bytes", label: "BYTES", caption: "Encode" },
  { key: "padding", label: "PADDING", caption: "Fit 512 bits" },
  { key: "schedule", label: "SCHEDULE", caption: "Expand W₀…W₆₃" },
  { key: "rounds", label: "64 ROUNDS", caption: "Mix + rotate" },
  { key: "digest", label: "DIGEST", caption: "256 bits" },
];

const aesStages = [
  { key: "plaintext", label: "PLAINTEXT", caption: "16-byte blocks" },
  { key: "key", label: "KEY EXPANSION", caption: "14 round keys" },
  { key: "sub", label: "SUB BYTES", caption: "S-box lookup" },
  { key: "shift", label: "SHIFT ROWS", caption: "Permute" },
  { key: "mix", label: "MIX COLUMNS", caption: "Diffuse" },
  { key: "cipher", label: "CIPHERTEXT", caption: "Encrypted" },
];

const chachaStages = [
  { key: "state", label: "STATE", caption: "Constants + key" },
  { key: "column", label: "COLUMNS", caption: "4 quarter-rounds" },
  { key: "diagonal", label: "DIAGONALS", caption: "4 quarter-rounds" },
  { key: "rounds", label: "20 ROUNDS", caption: "10 double-rounds" },
  { key: "keystream", label: "KEYSTREAM", caption: "Add initial state" },
  { key: "xor", label: "XOR", caption: "Encrypt bytes" },
];

const tlsStages = [
  { key: "client", label: "CLIENT HELLO", caption: "Versions + key share" },
  { key: "server", label: "SERVER HELLO", caption: "Select + key share" },
  { key: "secret", label: "ECDHE", caption: "Shared secret" },
  { key: "keys", label: "HKDF", caption: "Handshake keys" },
  { key: "identity", label: "CERTIFICATE", caption: "Authenticate server" },
  { key: "finished", label: "FINISHED", caption: "Verify transcript" },
  { key: "data", label: "APP DATA", caption: "AEAD records" },
];

const gpgStages = [
  { key: "message", label: "MESSAGE", caption: "Plaintext" },
  { key: "compress", label: "COMPRESS", caption: "Reduce patterns" },
  { key: "session", label: "SESSION KEY", caption: "Random symmetric key" },
  { key: "encrypt", label: "ENCRYPT", caption: "Fast bulk cipher" },
  { key: "wrap", label: "WRAP KEY", caption: "Recipient public key" },
  { key: "armor", label: "ASCII ARMOR", caption: "Portable output" },
];

const signaturesStages = [
  { key: "message", label: "MESSAGE", caption: "Original bytes" },
  { key: "hash", label: "HASH", caption: "Compact fingerprint" },
  { key: "private", label: "PRIVATE KEY", caption: "Sign digest" },
  { key: "signature", label: "SIGNATURE", caption: "Attach proof" },
  { key: "public", label: "PUBLIC KEY", caption: "Verify proof" },
  { key: "valid", label: "VALID", caption: "Untampered" },
];

const ecdsaStages = [
  { key: "key", label: "PRIVATE KEY", caption: "Scalar d" },
  { key: "public", label: "PUBLIC POINT", caption: "Q = dG" },
  { key: "hash", label: "HASH", caption: "Integer z" },
  { key: "nonce", label: "NONCE POINT", caption: "R = kG" },
  { key: "signature", label: "(r, s)", caption: "Two scalars" },
  { key: "verify", label: "VERIFY", caption: "Rebuild point" },
];

const aesSBox = [
  0x63,0x7c,0x77,0x7b,0xf2,0x6b,0x6f,0xc5,0x30,0x01,0x67,0x2b,0xfe,0xd7,0xab,0x76,
  0xca,0x82,0xc9,0x7d,0xfa,0x59,0x47,0xf0,0xad,0xd4,0xa2,0xaf,0x9c,0xa4,0x72,0xc0,
  0xb7,0xfd,0x93,0x26,0x36,0x3f,0xf7,0xcc,0x34,0xa5,0xe5,0xf1,0x71,0xd8,0x31,0x15,
  0x04,0xc7,0x23,0xc3,0x18,0x96,0x05,0x9a,0x07,0x12,0x80,0xe2,0xeb,0x27,0xb2,0x75,
  0x09,0x83,0x2c,0x1a,0x1b,0x6e,0x5a,0xa0,0x52,0x3b,0xd6,0xb3,0x29,0xe3,0x2f,0x84,
  0x53,0xd1,0x00,0xed,0x20,0xfc,0xb1,0x5b,0x6a,0xcb,0xbe,0x39,0x4a,0x4c,0x58,0xcf,
  0xd0,0xef,0xaa,0xfb,0x43,0x4d,0x33,0x85,0x45,0xf9,0x02,0x7f,0x50,0x3c,0x9f,0xa8,
  0x51,0xa3,0x40,0x8f,0x92,0x9d,0x38,0xf5,0xbc,0xb6,0xda,0x21,0x10,0xff,0xf3,0xd2,
  0xcd,0x0c,0x13,0xec,0x5f,0x97,0x44,0x17,0xc4,0xa7,0x7e,0x3d,0x64,0x5d,0x19,0x73,
  0x60,0x81,0x4f,0xdc,0x22,0x2a,0x90,0x88,0x46,0xee,0xb8,0x14,0xde,0x5e,0x0b,0xdb,
  0xe0,0x32,0x3a,0x0a,0x49,0x06,0x24,0x5c,0xc2,0xd3,0xac,0x62,0x91,0x95,0xe4,0x79,
  0xe7,0xc8,0x37,0x6d,0x8d,0xd5,0x4e,0xa9,0x6c,0x56,0xf4,0xea,0x65,0x7a,0xae,0x08,
  0xba,0x78,0x25,0x2e,0x1c,0xa6,0xb4,0xc6,0xe8,0xdd,0x74,0x1f,0x4b,0xbd,0x8b,0x8a,
  0x70,0x3e,0xb5,0x66,0x48,0x03,0xf6,0x0e,0x61,0x35,0x57,0xb9,0x86,0xc1,0x1d,0x9e,
  0xe1,0xf8,0x98,0x11,0x69,0xd9,0x8e,0x94,0x9b,0x1e,0x87,0xe9,0xce,0x55,0x28,0xdf,
  0x8c,0xa1,0x89,0x0d,0xbf,0xe6,0x42,0x68,0x41,0x99,0x2d,0x0f,0xb0,0x54,0xbb,0x16,
];

const aesRoundKey = [0x60,0x3d,0xeb,0x10,0x15,0xca,0x71,0xbe,0x2b,0x73,0xae,0xf0,0x85,0x7d,0x77,0x81];
const aes256Key = [
  0x60,0x3d,0xeb,0x10,0x15,0xca,0x71,0xbe,0x2b,0x73,0xae,0xf0,0x85,0x7d,0x77,0x81,
  0x1f,0x35,0x2c,0x07,0x3b,0x61,0x08,0xd7,0x2d,0x98,0x10,0xa3,0x09,0x14,0xdf,0xf4,
];
const shaConstants = [
  0x428a2f98,0x71374491,0xb5c0fbcf,0xe9b5dba5,0x3956c25b,0x59f111f1,0x923f82a4,0xab1c5ed5,
  0xd807aa98,0x12835b01,0x243185be,0x550c7dc3,0x72be5d74,0x80deb1fe,0x9bdc06a7,0xc19bf174,
  0xe49b69c1,0xefbe4786,0x0fc19dc6,0x240ca1cc,0x2de92c6f,0x4a7484aa,0x5cb0a9dc,0x76f988da,
  0x983e5152,0xa831c66d,0xb00327c8,0xbf597fc7,0xc6e00bf3,0xd5a79147,0x06ca6351,0x14292967,
  0x27b70a85,0x2e1b2138,0x4d2c6dfc,0x53380d13,0x650a7354,0x766a0abb,0x81c2c92e,0x92722c85,
  0xa2bfe8a1,0xa81a664b,0xc24b8b70,0xc76c51a3,0xd192e819,0xd6990624,0xf40e3585,0x106aa070,
  0x19a4c116,0x1e376c08,0x2748774c,0x34b0bcb5,0x391c0cb3,0x4ed8aa4a,0x5b9cca4f,0x682e6ff3,
  0x748f82ee,0x78a5636f,0x84c87814,0x8cc70208,0x90befffa,0xa4506ceb,0xbef9a3f7,0xc67178f2,
];
const shaInitial = [0x6a09e667,0xbb67ae85,0x3c6ef372,0xa54ff53a,0x510e527f,0x9b05688c,0x1f83d9ab,0x5be0cd19];

function bytesToHex(buffer: ArrayBuffer) {
  return Array.from(new Uint8Array(buffer))
    .map((byte) => byte.toString(16).padStart(2, "0"))
    .join("");
}

async function digest(value: string) {
  const bytes = new TextEncoder().encode(value);
  return bytesToHex(await crypto.subtle.digest("SHA-256", bytes));
}

async function doubleDigestTrace(value: string) {
  const bytes = new TextEncoder().encode(value);
  const firstPass = await crypto.subtle.digest("SHA-256", bytes);
  const secondPass = await crypto.subtle.digest("SHA-256", firstPass);
  return { first: bytesToHex(firstPass), second: bytesToHex(secondPass) };
}

function hexToBytes(value: string) {
  return new Uint8Array(value.match(/.{1,2}/g)?.map((byte) => parseInt(byte, 16)) || []);
}

async function doubleDigestBytes(value: Uint8Array) {
  const firstPass = await crypto.subtle.digest("SHA-256", new Uint8Array(value).buffer);
  return bytesToHex(await crypto.subtle.digest("SHA-256", firstPass));
}

async function buildMerkleRoot(transactions: string[]) {
  const leaves = await Promise.all(transactions.map(async (transaction) => (await doubleDigestTrace(transaction)).second));
  let level = [...leaves];
  while (level.length > 1) {
    if (level.length % 2 === 1) level.push(level[level.length - 1]);
    const next: string[] = [];
    for (let index = 0; index < level.length; index += 2) {
      next.push(await doubleDigestBytes(new Uint8Array([...hexToBytes(level[index]), ...hexToBytes(level[index + 1])])));
    }
    level = next;
  }
  return { leaves, root: level[0] || "" };
}

function modPowSafe(base: number, exponent: number, modulus: number) {
  let result = 1;
  let factor = base % modulus;
  let power = exponent;
  while (power > 0) {
    if (power % 2 === 1) result = (result * factor) % modulus;
    factor = (factor * factor) % modulus;
    power = Math.floor(power / 2);
  }
  return result;
}

type CurvePoint = { x: number; y: number } | null;

function modulo(value: number, modulus: number) {
  return ((value % modulus) + modulus) % modulus;
}

function inverseMod(value: number, modulus: number) {
  let [oldR, r] = [modulo(value, modulus), modulus];
  let [oldS, s] = [1, 0];
  while (r !== 0) {
    const quotient = Math.floor(oldR / r);
    [oldR, r] = [r, oldR - quotient * r];
    [oldS, s] = [s, oldS - quotient * s];
  }
  return modulo(oldS, modulus);
}

function addCurvePoints(left: CurvePoint, right: CurvePoint, prime = 17, curveA = 2): CurvePoint {
  if (!left) return right;
  if (!right) return left;
  if (left.x === right.x && modulo(left.y + right.y, prime) === 0) return null;
  const slope = left.x === right.x && left.y === right.y
    ? modulo((3 * left.x * left.x + curveA) * inverseMod(2 * left.y, prime), prime)
    : modulo((right.y - left.y) * inverseMod(right.x - left.x, prime), prime);
  const x = modulo(slope * slope - left.x - right.x, prime);
  const y = modulo(slope * (left.x - x) - left.y, prime);
  return { x, y };
}

function multiplyCurvePoint(scalar: number, point: CurvePoint): CurvePoint {
  let result: CurvePoint = null;
  let addend = point;
  let value = scalar;
  while (value > 0) {
    if (value % 2 === 1) result = addCurvePoints(result, addend);
    addend = addCurvePoints(addend, addend);
    value = Math.floor(value / 2);
  }
  return result;
}

function rotl32(value: number, count: number) {
  return ((value << count) | (value >>> (32 - count))) >>> 0;
}

function chachaQuarterRound(input: number[]) {
  let [a,b,c,d] = input;
  const states = [{ label: "INPUT", values: [a,b,c,d] }];
  a = (a + b) >>> 0; d = rotl32(d ^ a, 16);
  states.push({ label: "a += b; d ^= a; d ≪≪ 16", values: [a,b,c,d] });
  c = (c + d) >>> 0; b = rotl32(b ^ c, 12);
  states.push({ label: "c += d; b ^= c; b ≪≪ 12", values: [a,b,c,d] });
  a = (a + b) >>> 0; d = rotl32(d ^ a, 8);
  states.push({ label: "a += b; d ^= a; d ≪≪ 8", values: [a,b,c,d] });
  c = (c + d) >>> 0; b = rotl32(b ^ c, 7);
  states.push({ label: "c += d; b ^= c; b ≪≪ 7", values: [a,b,c,d] });
  return states;
}

function mutateQuarterRound(state: number[], a: number, b: number, c: number, d: number) {
  state[a] = (state[a] + state[b]) >>> 0; state[d] = rotl32(state[d] ^ state[a], 16);
  state[c] = (state[c] + state[d]) >>> 0; state[b] = rotl32(state[b] ^ state[c], 12);
  state[a] = (state[a] + state[b]) >>> 0; state[d] = rotl32(state[d] ^ state[a], 8);
  state[c] = (state[c] + state[d]) >>> 0; state[b] = rotl32(state[b] ^ state[c], 7);
}

function chachaBlockTrace() {
  const keyBytes = Array.from({ length: 32 }, (_, index) => index);
  const keyWords = Array.from({ length: 8 }, (_, index) =>
    keyBytes[index * 4] | (keyBytes[index * 4 + 1] << 8) | (keyBytes[index * 4 + 2] << 16) | (keyBytes[index * 4 + 3] << 24)
  ).map((word) => word >>> 0);
  const initial = [0x61707865,0x3320646e,0x79622d32,0x6b206574, ...keyWords, 1, 0x09000000,0x4a000000,0];
  const working = [...initial];
  const snapshots = [[...working]];
  for (let round = 0; round < 10; round++) {
    mutateQuarterRound(working, 0,4,8,12); mutateQuarterRound(working, 1,5,9,13);
    mutateQuarterRound(working, 2,6,10,14); mutateQuarterRound(working, 3,7,11,15);
    mutateQuarterRound(working, 0,5,10,15); mutateQuarterRound(working, 1,6,11,12);
    mutateQuarterRound(working, 2,7,8,13); mutateQuarterRound(working, 3,4,9,14);
    snapshots.push([...working]);
  }
  const finalWords = working.map((word, index) => (word + initial[index]) >>> 0);
  const keystream = finalWords.flatMap((word) => [word & 0xff, (word >>> 8) & 0xff, (word >>> 16) & 0xff, (word >>> 24) & 0xff]);
  return { initial, snapshots, finalWords, keystream };
}

function shortHex(value: string, size = 16) {
  if (!value) return "—";
  return `${value.slice(0, size)}…${value.slice(-8)}`;
}

function bytePreview(value: string) {
  return Array.from(new TextEncoder().encode(value))
    .slice(0, 12)
    .map((byte) => byte.toString(16).padStart(2, "0"))
    .join(" ");
}

function hex(value: number) {
  return value.toString(16).padStart(2, "0");
}

function wordHex(value: number) {
  return (value >>> 0).toString(16).padStart(8, "0");
}

function rotr(value: number, count: number) {
  return ((value >>> count) | (value << (32 - count))) >>> 0;
}

function buildShaTrace(value: string) {
  const source = new TextEncoder().encode(value);
  const totalLength = Math.ceil((source.length + 9) / 64) * 64;
  const padded = new Uint8Array(totalLength);
  padded.set(source);
  padded[source.length] = 0x80;
  let bitLength = source.length * 8;
  for (let index = 0; index < 8; index++) {
    padded[totalLength - 1 - index] = bitLength % 256;
    bitLength = Math.floor(bitLength / 256);
  }
  const schedule = new Array<number>(64).fill(0);
  for (let index = 0; index < 16; index++) {
    const offset = index * 4;
    schedule[index] = (
      (padded[offset] << 24) |
      (padded[offset + 1] << 16) |
      (padded[offset + 2] << 8) |
      padded[offset + 3]
    ) >>> 0;
  }
  for (let index = 16; index < 64; index++) {
    const x = schedule[index - 15];
    const y = schedule[index - 2];
    const small0 = rotr(x, 7) ^ rotr(x, 18) ^ (x >>> 3);
    const small1 = rotr(y, 17) ^ rotr(y, 19) ^ (y >>> 10);
    schedule[index] = (small1 + schedule[index - 7] + small0 + schedule[index - 16]) >>> 0;
  }
  let [a,b,c,d,e,f,g,h] = shaInitial;
  const rounds = [];
  for (let index = 0; index < 64; index++) {
    const before = [a,b,c,d,e,f,g,h];
    const big1 = rotr(e, 6) ^ rotr(e, 11) ^ rotr(e, 25);
    const choose = (e & f) ^ (~e & g);
    const t1 = (h + big1 + choose + shaConstants[index] + schedule[index]) >>> 0;
    const big0 = rotr(a, 2) ^ rotr(a, 13) ^ rotr(a, 22);
    const majority = (a & b) ^ (a & c) ^ (b & c);
    const t2 = (big0 + majority) >>> 0;
    h = g; g = f; f = e; e = (d + t1) >>> 0;
    d = c; c = b; b = a; a = (t1 + t2) >>> 0;
    rounds.push({ before, after: [a,b,c,d,e,f,g,h], big0, big1, choose, majority, t1, t2 });
  }
  return { padded, schedule, rounds, blocks: totalLength / 64 };
}

function expandAes256Key(key: number[]) {
  const words: number[][] = [];
  for (let index = 0; index < 8; index++) words.push(key.slice(index * 4, index * 4 + 4));
  let rcon = 1;
  for (let index = 8; index < 60; index++) {
    let temp = [...words[index - 1]];
    if (index % 8 === 0) {
      temp = [temp[1], temp[2], temp[3], temp[0]].map((value) => aesSBox[value]);
      temp[0] ^= rcon;
      rcon = gfMul(rcon, 2);
    } else if (index % 8 === 4) {
      temp = temp.map((value) => aesSBox[value]);
    }
    words.push(words[index - 8].map((value, byte) => value ^ temp[byte]));
  }
  const expanded = words.flat();
  return Array.from({ length: 15 }, (_, index) => expanded.slice(index * 16, index * 16 + 16));
}

function xorBytes(left: number[], right: number[]) {
  return left.map((value, index) => value ^ right[index]);
}

function aesEncryptBlock(block: number[], roundKeys: number[][]) {
  let state = xorBytes(block, roundKeys[0]);
  for (let round = 1; round < 14; round++) {
    state = state.map((value) => aesSBox[value]);
    state = shiftRows(state);
    state = mixColumns(state);
    state = xorBytes(state, roundKeys[round]);
  }
  state = state.map((value) => aesSBox[value]);
  state = shiftRows(state);
  return xorBytes(state, roundKeys[14]);
}

function counterBlock(seed: number, blockIndex: number) {
  const counter = new Array(16).fill(0);
  counter[0] = 0xc1;
  counter[1] = 0xf3;
  counter[11] = seed;
  const value = blockIndex + 1;
  counter[12] = (value >>> 24) & 0xff;
  counter[13] = (value >>> 16) & 0xff;
  counter[14] = (value >>> 8) & 0xff;
  counter[15] = value & 0xff;
  return counter;
}

function gfMul(a: number, b: number) {
  let result = 0;
  let left = a;
  let right = b;
  while (right) {
    if (right & 1) result ^= left;
    left = (left << 1) ^ (left & 0x80 ? 0x11b : 0);
    right >>= 1;
  }
  return result & 0xff;
}

function shiftRows(state: number[]) {
  const output = [...state];
  for (let row = 0; row < 4; row++) {
    for (let column = 0; column < 4; column++) {
      output[row + 4 * column] = state[row + 4 * ((column + row) % 4)];
    }
  }
  return output;
}

function mixColumns(state: number[]) {
  const output = [...state];
  for (let column = 0; column < 4; column++) {
    const offset = column * 4;
    const [a, b, c, d] = state.slice(offset, offset + 4);
    output[offset] = gfMul(a, 2) ^ gfMul(b, 3) ^ c ^ d;
    output[offset + 1] = a ^ gfMul(b, 2) ^ gfMul(c, 3) ^ d;
    output[offset + 2] = a ^ b ^ gfMul(c, 2) ^ gfMul(d, 3);
    output[offset + 3] = gfMul(a, 3) ^ b ^ c ^ gfMul(d, 2);
  }
  return output;
}

function DeepDive({
  step,
  title,
  explanation,
  formula,
  input,
  output,
}: {
  step: string;
  title: string;
  explanation: string;
  formula: string;
  input?: string;
  output?: string;
}) {
  return (
    <div className="deep-dive">
      <div className="deep-heading">
        <span>{step}</span>
        <div><small>WHAT IS HAPPENING</small><h3>{title}</h3></div>
      </div>
      <p>{explanation}</p>
      <div className="formula"><span>OPERATION</span><code>{formula}</code></div>
      {(input || output) && (
        <div className="before-after">
          <div><span>IN</span><code>{input || "—"}</code></div>
          <b>→</b>
          <div><span>OUT</span><code>{output || "—"}</code></div>
        </div>
      )}
    </div>
  );
}

function CharacterBytes({ value }: { value: string }) {
  return (
    <div className="character-bytes" aria-label="Characters converted to UTF-8 bytes">
      {Array.from(value).slice(0, 10).map((character, index) => {
        const byte = new TextEncoder().encode(character)[0];
        return (
          <div key={`${character}-${index}`}>
            <strong>{character === " " ? "␠" : character}</strong>
            <code>{hex(byte)}</code>
            <small>{byte.toString(2).padStart(8, "0")}</small>
          </div>
        );
      })}
    </div>
  );
}

function DepthSwitch({ depth, onChange }: { depth: Depth; onChange: (depth: Depth) => void }) {
  const options: Array<{ id: Depth; label: string; note: string }> = [
    { id: "concept", label: "GUIDED", note: "explain as I go" },
    { id: "mechanics", label: "FREE LAB", note: "controls first" },
    { id: "trace", label: "TRACE LAB", note: "every value" },
  ];
  return (
    <div className="depth-switch" role="group" aria-label="Explanation depth">
      <span>EXPLANATION DEPTH</span>
      {options.map((option) => (
        <button className={depth === option.id ? "active" : ""} key={option.id} onClick={() => onChange(option.id)}>
          <strong>{option.label}</strong><small>{option.note}</small>
        </button>
      ))}
    </div>
  );
}

function InfoTip({ children }: { children: string }) {
  return (
    <span className="info-tip">
      <button type="button" aria-label={`About: ${children}`}>?</button>
      <span role="tooltip">{children}</span>
    </span>
  );
}

function popcount32(value: number) {
  let bits = value >>> 0;
  bits = bits - ((bits >>> 1) & 0x55555555);
  bits = (bits & 0x33333333) + ((bits >>> 2) & 0x33333333);
  return (((bits + (bits >>> 4)) & 0x0f0f0f0f) * 0x01010101) >>> 24;
}

function hexHamming(left: string, right: string) {
  if (!left || !right) return 0;
  let distance = 0;
  for (let index = 0; index < Math.min(left.length, right.length); index++) {
    distance += popcount32(parseInt(left[index], 16) ^ parseInt(right[index], 16));
  }
  return distance;
}

function ShaAvalancheWorkbench({ message, onChange }: { message: string; onChange: (value: string) => void }) {
  const [comparison, setComparison] = useState("hello, cryptographeq");
  const [hashes, setHashes] = useState(["", ""]);
  const [round, setRound] = useState(0);
  useEffect(() => {
    let current = true;
    Promise.all([digest(message), digest(comparison)]).then((values) => current && setHashes(values));
    return () => { current = false; };
  }, [message, comparison]);
  const traceA = useMemo(() => buildShaTrace(message), [message]);
  const traceB = useMemo(() => buildShaTrace(comparison), [comparison]);
  const distances = traceA.rounds.map((item, index) =>
    item.after.reduce((total, word, register) => total + popcount32(word ^ traceB.rounds[index].after[register]), 0)
  );
  const inputBytesA = Array.from(new TextEncoder().encode(message));
  const inputBytesB = Array.from(new TextEncoder().encode(comparison));
  const inputDistance = inputBytesA.length === inputBytesB.length
    ? inputBytesA.reduce((total, byte, index) => total + popcount32(byte ^ inputBytesB[index]), 0)
    : Math.abs(inputBytesA.length - inputBytesB.length) * 8 + 1;
  const digestDistance = hexHamming(hashes[0], hashes[1]);
  const flipBit = (byteIndex: number, bitIndex: number) => {
    const bytes = Array.from(new TextEncoder().encode(comparison));
    if (byteIndex >= bytes.length || bytes[byteIndex] > 127) return;
    bytes[byteIndex] ^= 1 << (7 - bitIndex);
    setComparison(String.fromCharCode(...bytes));
  };
  return (
    <div className="play-workbench avalanche-workbench">
      <div className="workbench-title">
        <div><span>LIVE EXPERIMENT 01</span><h2>Cause an avalanche.</h2></div>
        <p>Change message B by one bit. The bars show how many of the 256 working-state bits differ after each compression round.</p>
      </div>
      <div className="compare-inputs">
        <label><span>MESSAGE A <InfoTip>Baseline message. SHA-256 reads its exact UTF-8 bytes.</InfoTip></span><input value={message} maxLength={55} onChange={(event) => onChange(event.target.value)} /><code>{shortHex(hashes[0], 16)}</code></label>
        <div className="versus">VS</div>
        <label><span>MESSAGE B <InfoTip>Comparison message. Flip a bit below or type freely.</InfoTip></span><input value={comparison} maxLength={55} onChange={(event) => setComparison(event.target.value)} /><code>{shortHex(hashes[1], 16)}</code></label>
      </div>
      <div className="bit-flipper">
        <span className="card-label">MESSAGE B / CLICK AN INPUT BIT TO FLIP IT <InfoTip>Each row is one UTF-8 byte. The leftmost button is the most significant bit.</InfoTip></span>
        <div>{inputBytesB.slice(0, 10).map((byte, byteIndex) => <article key={byteIndex}><strong>{comparison[byteIndex] === " " ? "␠" : comparison[byteIndex] || "?"}</strong>{Array.from({length:8},(_,bitIndex)=><button onClick={() => flipBit(byteIndex, bitIndex)} key={bitIndex}>{(byte >>> (7-bitIndex)) & 1}</button>)}</article>)}</div>
      </div>
      <div className="avalanche-chart">
        <div className="chart-head"><span>ROUND-BY-ROUND STATE DIFFERENCE <InfoTip>Hamming distance counts positions whose bits differ between the two 256-bit working states.</InfoTip></span><strong>ROUND {round}: {distances[round]} / 256 bits</strong></div>
        <div className="bars">{distances.map((value,index)=><button aria-label={`Round ${index}: ${value} bits differ`} className={round===index?"active":""} onClick={()=>setRound(index)} key={index}><i style={{height:`${Math.max(2,(value/256)*100)}%`}} /></button>)}</div>
      </div>
      <div className="experiment-score">
        <div><span>INPUT DIFFERENCE <InfoTip>How many input bits differ before hashing begins.</InfoTip></span><strong>{inputDistance} bit{inputDistance===1?"":"s"}</strong></div>
        <div><span>DIGEST DIFFERENCE <InfoTip>For unrelated SHA-256 digests, about half of the 256 bits should differ.</InfoTip></span><strong>{digestDistance} / 256 bits</strong></div>
        <div className={inputDistance===1 && digestDistance>100 ? "complete" : ""}><span>CHALLENGE</span><strong>{inputDistance===1 && digestDistance>100 ? "AVALANCHE ACHIEVED ✓" : "MAKE EXACTLY 1 INPUT BIT DIFFER"}</strong></div>
      </div>
    </div>
  );
}

type AesMode = "ECB" | "CBC" | "CTR" | "GCM";

function AesModesWorkbench({ message }: { message: string }) {
  const [mode, setMode] = useState<AesMode>("CBC");
  const [nonce, setNonce] = useState(7);
  const [tampered, setTampered] = useState(false);
  const keys = useMemo(() => expandAes256Key(aes256Key), []);
  const plainBlock = Array.from(new TextEncoder().encode(message.padEnd(16, " "))).slice(0,16);
  const plainBlocks = [plainBlock, plainBlock, plainBlock];
  const encrypted = useMemo(() => {
    if (mode === "ECB") return plainBlocks.map((block) => aesEncryptBlock(block, keys));
    if (mode === "CBC") {
      let previous = counterBlock(nonce, 0);
      return plainBlocks.map((block) => {
        const result = aesEncryptBlock(xorBytes(block, previous), keys);
        previous = result;
        return result;
      });
    }
    return plainBlocks.map((block, index) => xorBytes(block, aesEncryptBlock(counterBlock(nonce, index), keys)));
  }, [mode, nonce, message, keys]);
  const shown = encrypted.map((block,index) => block.map((byte,byteIndex) => tampered && index===1 && byteIndex===0 ? byte ^ 0x01 : byte));
  const sameCipherBlocks = encrypted[0].every((byte,index)=>byte===encrypted[1][index]);
  const modeCopy: Record<AesMode,string> = {
    ECB:"Each block is encrypted independently. Equal plaintext blocks leak visible equality.",
    CBC:"Each plaintext block is XORed with the previous ciphertext block before AES.",
    CTR:"AES encrypts unique counter blocks; the resulting keystream is XORed with plaintext.",
    GCM:"GCM uses a counter-mode core plus authentication over ciphertext and associated data.",
  };
  const tamperCopy: Record<AesMode,string> = {
    ECB:"One ciphertext block decrypts to garbage; other blocks survive.",
    CBC:"The edited block decrypts to garbage and flips one bit in the next plaintext block.",
    CTR:"Exactly the corresponding plaintext bit flips.",
    GCM:"Authentication tag mismatch: reject the entire message.",
  };
  return (
    <div className="play-workbench aes-modes-workbench">
      <div className="workbench-title"><div><span>LIVE EXPERIMENT 02</span><h2>Make the mode matter.</h2></div><p>Three identical plaintext blocks enter real AES-256 block operations. Change the mode, nonce, or ciphertext and observe what propagates.</p></div>
      <div className="mode-controls">
        <div><span>BLOCK MODE <InfoTip>A mode defines how AES’s 16-byte block primitive protects messages of arbitrary length.</InfoTip></span>{(["ECB","CBC","CTR","GCM"] as AesMode[]).map((item)=><button className={mode===item?"active":""} onClick={()=>{setMode(item);setTampered(false)}} key={item}>{item}</button>)}</div>
        <label><span>{mode==="CBC"?"IV":"NONCE"} / {nonce} <InfoTip>A public, unique starting value. Reuse can leak relationships or break authentication, depending on the mode.</InfoTip></span><input type="range" min="0" max="255" value={nonce} onChange={(event)=>setNonce(Number(event.target.value))} disabled={mode==="ECB"} /></label>
        <button className={tampered?"tampered":""} onClick={()=>setTampered((value)=>!value)}>{tampered?"RESTORE CIPHERTEXT":"FLIP 1 CIPHERTEXT BIT"}</button>
      </div>
      <p className="mode-explanation">{modeCopy[mode]}</p>
      <div className="block-flow">
        <div className="block-row"><span>PLAIN</span>{plainBlocks.map((block,index)=><code key={index}><small>P{index}</small>{block.slice(0,6).map(hex).join(" ")}…</code>)}</div>
        <div className="block-links"><span /><b>{mode==="ECB"?"↓ independent ↓":mode==="CBC"?"↘ chained XOR ↘":"↓ unique counter ↓"}</b><span /></div>
        <div className="block-row cipher"><span>CIPHER</span>{shown.map((block,index)=><code className={tampered&&index===1?"changed":""} key={index}><small>C{index}</small>{block.slice(0,6).map(hex).join(" ")}…</code>)}</div>
      </div>
      <div className="experiment-score">
        <div><span>EQUAL OUTPUT BLOCKS? <InfoTip>Secure modern modes hide repeated plaintext patterns.</InfoTip></span><strong>{sameCipherBlocks?"YES — PATTERN LEAK":"NO — PATTERN HIDDEN"}</strong></div>
        <div><span>TAMPER RESULT <InfoTip>Encryption without authentication may decrypt modified data without warning.</InfoTip></span><strong>{tampered?tamperCopy[mode]:"UNCHANGED"}</strong></div>
        <div className={mode==="GCM"&&tampered?"complete":""}><span>CHALLENGE</span><strong>{mode==="GCM"&&tampered?"TAMPERING DETECTED ✓":"FIND THE MODE THAT REJECTS EDITS"}</strong></div>
      </div>
    </div>
  );
}

function ShaRoundExplorer({ value }: { value: string }) {
  const trace = useMemo(() => buildShaTrace(value), [value]);
  const [round, setRound] = useState(0);
  useEffect(() => setRound(0), [value]);
  const current = trace.rounds[round];
  const registers = ["a","b","c","d","e","f","g","h"];

  return (
    <div className="full-trace-panel sha-round-explorer">
      <div className="trace-title">
        <div><span>FULL TRACE / COMPRESSION</span><h2>Open round {round} of 63.</h2></div>
        <p>This follows the first 512-bit block. {trace.blocks > 1 ? `Your message has ${trace.blocks} blocks; later blocks begin from the prior block’s final state.` : "The whole message fits in this one block."}</p>
      </div>
      <div className="round-scrubber">
        <label><span>ROUND</span><strong>{String(round).padStart(2, "0")}</strong></label>
        <input type="range" min="0" max="63" value={round} onChange={(event) => setRound(Number(event.target.value))} />
      </div>
      <div className="round-operands">
        <div><span>W[{round}] / MESSAGE WORD</span><code>0x{wordHex(trace.schedule[round])}</code></div>
        <b>+</b>
        <div><span>K[{round}] / ROUND CONSTANT</span><code>0x{wordHex(shaConstants[round])}</code></div>
        <b>+</b>
        <div><span>T₁</span><code>0x{wordHex(current.t1)}</code></div>
        <b>/</b>
        <div><span>T₂</span><code>0x{wordHex(current.t2)}</code></div>
      </div>
      <div className="register-table">
        <span className="card-label">WORKING REGISTERS / BEFORE → AFTER</span>
        <div>
          {registers.map((register, index) => (
            <article key={register}>
              <strong>{register}</strong>
              <code>{wordHex(current.before[index])}</code>
              <b>↓</b>
              <code>{wordHex(current.after[index])}</code>
            </article>
          ))}
        </div>
      </div>
      <div className="boolean-trace">
        <div><span>Σ₁(e)</span><code>ROTR⁶ ⊕ ROTR¹¹ ⊕ ROTR²⁵<br />= {wordHex(current.big1)}</code></div>
        <div><span>Ch(e,f,g)</span><code>(e ∧ f) ⊕ (¬e ∧ g)<br />= {wordHex(current.choose)}</code></div>
        <div><span>Σ₀(a)</span><code>ROTR² ⊕ ROTR¹³ ⊕ ROTR²²<br />= {wordHex(current.big0)}</code></div>
        <div><span>Maj(a,b,c)</span><code>(a ∧ b) ⊕ (a ∧ c) ⊕ (b ∧ c)<br />= {wordHex(current.majority)}</code></div>
      </div>
      <div className="schedule-grid">
        <span className="card-label">W₀…W₆₃ / SELECT A ROUND WORD</span>
        <div>{trace.schedule.map((word, index) => <button className={round === index ? "active" : ""} onClick={() => setRound(index)} key={index}><small>{index}</small><code>{wordHex(word)}</code></button>)}</div>
      </div>
    </div>
  );
}

function AesKeyExplorer() {
  const roundKeys = useMemo(() => expandAes256Key(aes256Key), []);
  const [round, setRound] = useState(0);
  return (
    <div className="full-trace-panel aes-key-explorer">
      <div className="trace-title">
        <div><span>FULL TRACE / AES-256 KEY SCHEDULE</span><h2>One key becomes fifteen.</h2></div>
        <p>The 32-byte master key expands into 240 bytes: one initial key plus one key for each of fourteen rounds.</p>
      </div>
      <div className="key-source">
        <span>256-BIT MASTER KEY</span>
        <code>{aes256Key.map(hex).join(" ")}</code>
      </div>
      <div className="round-key-picker">
        {roundKeys.map((_, index) => <button className={round === index ? "active" : ""} onClick={() => setRound(index)} key={index}>RK {String(index).padStart(2, "0")}</button>)}
      </div>
      <div className="key-inspector">
        <div>
          <span className="card-label">ROUND KEY {round} / 128 BITS</span>
          <div className="byte-matrix">{roundKeys[round].map((value, index) => <code key={index}>{hex(value)}</code>)}</div>
        </div>
        <div>
          <span className="card-label">HOW EXPANSION WORKS</span>
          <code className="key-formula">word[i] = word[i−8] XOR temp</code>
          <p>Every eighth word applies <strong>RotWord</strong>, <strong>SubWord</strong>, and a changing round constant. Halfway through each eight-word group, AES-256 applies another SubWord.</p>
          <div className="key-legend"><span>RotWord</span><b>rotate 4 bytes</b><span>SubWord</span><b>S-box each byte</b><span>Rcon</span><b>break symmetry</b></div>
        </div>
      </div>
    </div>
  );
}

function RsaKeyExplorer() {
  const p = 61;
  const q = 53;
  const n = p * q;
  const phi = (p - 1) * (q - 1);
  const e = 17;
  const d = 2753;
  const digestValue = 65;
  const signature = modPowSafe(digestValue, d, n);
  const recovered = modPowSafe(signature, e, n);
  const exponentBits = d.toString(2);
  let accumulator = 1;
  const exponentTrace = Array.from(exponentBits).map((bit, index) => {
    const squared = (accumulator * accumulator) % n;
    accumulator = bit === "1" ? (squared * digestValue) % n : squared;
    return { index, bit, squared, result: accumulator };
  });
  return (
    <div className="full-trace-panel rsa-key-explorer">
      <div className="trace-title">
        <div><span>FULL TRACE / TOY RSA</span><h2>Forge the keypair.</h2></div>
        <p>These deliberately tiny primes expose the arithmetic. Real RSA uses randomly generated primes whose product is typically 2048–4096 bits.</p>
      </div>
      <div className="rsa-equation-chain">
        <div><span>CHOOSE PRIMES</span><code>p = {p.toString()}<br />q = {q.toString()}</code></div><b>→</b>
        <div><span>MODULUS</span><code>n = p·q<br />= {n.toString()}</code></div><b>→</b>
        <div><span>TOTIENT</span><code>φ = (p−1)(q−1)<br />= {phi.toString()}</code></div><b>→</b>
        <div><span>KEY EXPONENTS</span><code>e = {e.toString()}<br />d = {d.toString()}</code></div>
      </div>
      <div className="inverse-proof">
        <div><span className="card-label">EXTENDED EUCLIDEAN ALGORITHM / FIND d = e⁻¹ mod φ</span><code>3120 = 17 × 183 + 9<br />17 = 9 × 1 + 8<br />9 = 8 × 1 + 1<br /><strong>1 = 2 × 3120 − 367 × 17</strong><br />−367 mod 3120 = <strong>2753</strong></code></div>
        <div><span className="card-label">KEYS</span><code>public  = (n={n.toString()}, e={e.toString()})<br />private = (n={n.toString()}, d={d.toString()})</code><p>The public key verifies. The private exponent signs and must remain secret.</p></div>
      </div>
      <div className="rsa-sign-proof">
        <div><span>SIGN TOY DIGEST</span><code>s = {digestValue.toString()}^{d.toString()} mod {n.toString()}<br /><strong>s = {signature.toString()}</strong></code></div>
        <b>→</b>
        <div><span>VERIFY</span><code>m′ = {signature.toString()}^{e.toString()} mod {n.toString()}<br /><strong>m′ = {recovered.toString()} = m ✓</strong></code></div>
      </div>
      <div className="square-multiply">
        <span className="card-label">SQUARE-AND-MULTIPLY / d = {d.toString()} = {exponentBits}₂</span>
        <div>{exponentTrace.map((item) => <article key={item.index}><small>BIT {item.index}: {item.bit}</small><code>square → {item.squared.toString()}<br />{item.bit === "1" ? `× 65 → ${item.result}` : `keep → ${item.result}`}</code></article>)}</div>
      </div>
      <p className="trace-warning">Textbook RSA is shown only to expose the number theory. Secure systems hash and encode signatures with RSA-PSS; encryption uses randomized OAEP padding.</p>
    </div>
  );
}

function BitcoinFullTrace() {
  const [tree, setTree] = useState<string[]>([]);
  useEffect(() => {
    let current = true;
    const build = async () => {
      const leaves = await Promise.all(["alice→bob:1.2","coinbase→miner:3.125","carol→dan:0.4","eve→frank:0.08"].map(async (transaction) => (await doubleDigestTrace(transaction)).second));
      const left = await doubleDigestBytes(new Uint8Array([...hexToBytes(leaves[0]), ...hexToBytes(leaves[1])]));
      const right = await doubleDigestBytes(new Uint8Array([...hexToBytes(leaves[2]), ...hexToBytes(leaves[3])]));
      const root = await doubleDigestBytes(new Uint8Array([...hexToBytes(left), ...hexToBytes(right)]));
      if (current) setTree([...leaves, left, right, root]);
    };
    build();
    return () => { current = false; };
  }, []);
  const compact = 0x17034219;
  const exponent = compact >>> 24;
  const coefficient = compact & 0x007fffff;
  return (
    <div className="full-trace-panel bitcoin-full-trace">
      <div className="trace-title">
        <div><span>FULL TRACE / BLOCK CONSTRUCTION</span><h2>From transactions to target.</h2></div>
        <p>A real block header is exactly 80 serialized bytes. Its Merkle root commits to the ordered transaction list without placing the transactions inside the header.</p>
      </div>
      <div className="merkle-lab">
        <span className="card-label">DOUBLE-SHA-256 MERKLE TREE / SHORTENED HASHES</span>
        <div className="merkle-level leaves">
          {["TX₀","TX₁","TX₂","TX₃"].map((label, index) => <div key={label}><span>{label}</span><code>{shortHex(tree[index] || "", 8)}</code></div>)}
        </div>
        <div className="merkle-connect">╲ ╱　　　　　　　　　╲ ╱</div>
        <div className="merkle-level branches">
          <div><span>H(TX₀ ∥ TX₁)</span><code>{shortHex(tree[4] || "", 10)}</code></div>
          <div><span>H(TX₂ ∥ TX₃)</span><code>{shortHex(tree[5] || "", 10)}</code></div>
        </div>
        <div className="merkle-connect">╲　　　　　╱</div>
        <div className="merkle-level root"><div><span>MERKLE ROOT</span><code>{shortHex(tree[6] || "", 14)}</code></div></div>
      </div>
      <div className="header-serialization">
        <span className="card-label">80-BYTE HEADER / ON-WIRE ORDER</span>
        <div><article><span>VERSION</span><strong>4 bytes</strong><code>00000020</code></article><article><span>PREVIOUS BLOCK</span><strong>32 bytes</strong><code>little-endian hash</code></article><article><span>MERKLE ROOT</span><strong>32 bytes</strong><code>little-endian root</code></article><article><span>TIME</span><strong>4 bytes</strong><code>20 cd a9 66</code></article><article><span>nBITS</span><strong>4 bytes</strong><code>19 42 03 17</code></article><article><span>NONCE</span><strong>4 bytes</strong><code>changes each try</code></article></div>
      </div>
      <div className="target-decoder">
        <div><span>COMPACT nBITS</span><code>0x{compact.toString(16)}</code></div><b>→</b>
        <div><span>EXPONENT</span><code>0x{exponent.toString(16)} = {exponent}</code></div><b>+</b>
        <div><span>COEFFICIENT</span><code>0x{coefficient.toString(16)}</code></div><b>→</b>
        <div><span>FULL TARGET</span><code>{coefficient} × 256^({exponent}−3)</code></div>
      </div>
      <p className="trace-warning">Displayed header values are educational examples. Bitcoin hashes serialized bytes and displays many hashes in the reverse byte order from their internal representation.</p>
    </div>
  );
}

function Pipeline({
  stages,
  active,
  accent = "lime",
}: {
  stages: typeof shaStages;
  active: number;
  accent?: string;
}) {
  return (
    <div className={`pipeline accent-${accent}`}>
      {stages.map((stage, index) => (
        <div className="pipeline-segment" key={stage.key}>
          <div className={`pipeline-node ${index <= active ? "is-active" : ""}`}>
            <span className="node-index">{String(index + 1).padStart(2, "0")}</span>
            <strong>{stage.label}</strong>
            <small>{stage.caption}</small>
          </div>
          {index < stages.length - 1 && (
            <div className={`pipeline-link ${index < active ? "is-active" : ""}`}>
              <span />
            </div>
          )}
        </div>
      ))}
    </div>
  );
}

function SectionHeader({
  eyebrow,
  title,
  description,
  badge,
}: {
  eyebrow: string;
  title: string;
  description: string;
  badge?: string;
}) {
  return (
    <header className="lab-header">
      <div>
        <p className="eyebrow">{eyebrow}</p>
        <h1>{title}</h1>
        <p className="lab-description">{description}</p>
      </div>
      {badge && <span className="protocol-badge">{badge}</span>}
    </header>
  );
}

function Controls({
  running,
  active,
  total,
  onToggle,
  onStep,
  onReset,
}: {
  running: boolean;
  active: number;
  total: number;
  onToggle: () => void;
  onStep: () => void;
  onReset: () => void;
}) {
  return (
    <div className="controls">
      <button className="primary-button" onClick={onToggle}>
        <span>{running ? "Ⅱ" : "▶"}</span> {running ? "PAUSE" : "ANIMATE"}
      </button>
      <button className="ghost-button" onClick={onStep} disabled={running}>
        STEP →
      </button>
      <button className="text-button" onClick={onReset}>
        RESET
      </button>
      <span className="step-readout">
        STEP {String(active + 1).padStart(2, "0")} / {String(total).padStart(2, "0")} · AUTO 1.9s
      </span>
    </div>
  );
}

function useAnimation(total: number) {
  const [active, setActive] = useState(0);
  const [running, setRunning] = useState(false);

  useEffect(() => {
    if (!running) return;
    const timer = window.setInterval(() => {
      setActive((current) => {
        if (current >= total - 1) {
          setRunning(false);
          return current;
        }
        return current + 1;
      });
    }, 1900);
    return () => window.clearInterval(timer);
  }, [running, total]);

  return {
    active,
    running,
    toggle: () => {
      if (active >= total - 1) setActive(0);
      setRunning((value) => !value);
    },
    step: () => setActive((value) => (value + 1) % total),
    reset: () => {
      setRunning(false);
      setActive(0);
    },
  };
}

function ShaLab({ depth }: { depth: Depth }) {
  const [input, setInput] = useState("hello, cryptographer");
  const [hash, setHash] = useState("");
  const animation = useAnimation(shaStages.length);

  useEffect(() => {
    let current = true;
    digest(input).then((result) => current && setHash(result));
    return () => {
      current = false;
    };
  }, [input]);

  const detail = [
    `"${input || "∅"}"`,
    bytePreview(input) || "empty byte sequence",
    `${new TextEncoder().encode(input).length * 8} data bits + 1 + zeroes + 64-bit length`,
    "W[0]…W[63] derived with σ₀, σ₁ and modular addition",
    "a b c d e f g h  ⟲  Ch  Maj  Σ₀  Σ₁",
    hash,
  ][animation.active];
  const firstByte = new TextEncoder().encode(input)[0] ?? 0;
  const shaDeep = [
    {
      title: "Read the exact message",
      explanation: "SHA-256 does not understand words. It receives an exact sequence of bytes, so capitalization, spaces, and punctuation all matter.",
      formula: `text = ${JSON.stringify(input || "")}`,
      input: input || "empty string",
      output: `${new TextEncoder().encode(input).length} UTF-8 byte(s)`,
    },
    {
      title: "Encode every character as bytes",
      explanation: "UTF-8 maps each character to one or more 8-bit values. For ordinary ASCII, one character becomes one byte.",
      formula: `'${input[0] || "∅"}' → 0x${hex(firstByte)} → ${firstByte.toString(2).padStart(8, "0")}`,
      input: input.slice(0, 10) || "∅",
      output: bytePreview(input) || "no bytes",
    },
    {
      title: "Append a 1 bit, zeroes, and the length",
      explanation: "Padding makes the message exactly 64 bits short of a 512-bit boundary. The final 64 bits store the original bit length.",
      formula: `L=${new TextEncoder().encode(input).length * 8};  message ∥ 1 ∥ 0…0 ∥ uint64(L)`,
      input: `${new TextEncoder().encode(input).length * 8} message bits`,
      output: `${Math.max(1, Math.ceil((new TextEncoder().encode(input).length + 9) / 64))} × 512-bit block(s)`,
    },
    {
      title: "Expand 16 words into 64",
      explanation: "Each 512-bit block begins as sixteen 32-bit words. Rotations, shifts, XOR, and addition derive forty-eight more words so every input region influences many rounds.",
      formula: "W[t] = σ₁(W[t−2]) + W[t−7] + σ₀(W[t−15]) + W[t−16] mod 2³²",
      input: "W[0] … W[15]",
      output: "W[0] … W[63]",
    },
    {
      title: "Mix eight 32-bit working registers",
      explanation: "For 64 rounds, Ch selects bits, Maj votes between bits, and rotated sums move influence through registers a–h. Addition wraps at 32 bits.",
      formula: "T₁ = h + Σ₁(e) + Ch(e,f,g) + K[t] + W[t];  T₂ = Σ₀(a) + Maj(a,b,c)",
      input: "a b c d e f g h + K[t] + W[t]",
      output: "new a b c d e f g h",
    },
    {
      title: "Join eight final 32-bit words",
      explanation: "The final register values are added to the initial hash state and concatenated. The result is always 256 bits, regardless of input length.",
      formula: "H₀ ∥ H₁ ∥ H₂ ∥ H₃ ∥ H₄ ∥ H₅ ∥ H₆ ∥ H₇",
      input: "8 × 32-bit final state words",
      output: shortHex(hash, 24),
    },
  ][animation.active];

  return (
    <section className="lab-panel">
      <SectionHeader
        eyebrow="HASH FUNCTION / FIPS 180-4"
        title="SHA-256, unfolded."
        description="Watch a message become a fixed 256-bit fingerprint. Hashing is deterministic and one-way—it is not encryption."
        badge="NO SECRET KEY"
      />
      <ShaAvalancheWorkbench message={input} onChange={(value) => { setInput(value); animation.reset(); }} />
      {depth !== "mechanics" && <>
      <div className="input-row">
        <label>
          <span>MESSAGE</span>
          <input
            value={input}
            maxLength={80}
            onChange={(event) => {
              setInput(event.target.value);
              animation.reset();
            }}
            aria-label="Message to hash"
          />
        </label>
        <div className="metric">
          <span>INPUT SIZE</span>
          <strong>{new TextEncoder().encode(input).length} bytes</strong>
        </div>
        <div className="metric">
          <span>OUTPUT SIZE</span>
          <strong>256 bits</strong>
        </div>
      </div>
      <Pipeline stages={shaStages} active={animation.active} />
      {depth !== "concept" && <DeepDive step={`STEP ${String(animation.active + 1).padStart(2, "0")}`} {...shaDeep} />}
      {depth === "trace" && animation.active <= 2 && <CharacterBytes value={input} />}
      <div className="inspection-grid">
        <div className="inspection-card code-card">
          <span className="card-label">LIVE STATE / {shaStages[animation.active].label}</span>
          <code>{detail}</code>
        </div>
        <div className="inspection-card">
          <span className="card-label">THE IMPORTANT PROPERTY</span>
          <p>
            Change one character and roughly half the digest bits flip. This is the
            <em> avalanche effect</em>.
          </p>
        </div>
      </div>
      <Controls {...animation} total={shaStages.length} onToggle={animation.toggle} onStep={animation.step} onReset={animation.reset} />
      <div className="digest-output">
        <span>SHA-256</span>
        <code>{hash}</code>
        <button onClick={() => navigator.clipboard?.writeText(hash)} aria-label="Copy digest">COPY</button>
      </div>
      {depth === "trace" && <ShaRoundExplorer value={input} />}
      </>}
    </section>
  );
}

function AesLab({ depth }: { depth: Depth }) {
  const animation = useAnimation(aesStages.length);
  const [message, setMessage] = useState("meet at 22:00");
  const aesTrace = useMemo(() => {
    const input = Array.from(new TextEncoder().encode(message.padEnd(16, " "))).slice(0, 16);
    const addKey = input.map((value, index) => value ^ aesRoundKey[index]);
    const substituted = addKey.map((value) => aesSBox[value]);
    const shifted = shiftRows(substituted);
    const mixed = mixColumns(shifted);
    return [input, addKey, substituted, shifted, mixed, mixed];
  }, [message]);
  const matrix = aesTrace[animation.active];
  const aesDeep = [
    {
      title: "Arrange 16 bytes as a state",
      explanation: "AES works on 128-bit blocks. Sixteen plaintext bytes fill a 4×4 state matrix column by column; longer messages are split into more blocks by a secure mode.",
      formula: "state[row, col] = plaintext[4 × col + row]",
      input: message.slice(0, 16),
      output: aesTrace[0].map(hex).join(" "),
    },
    {
      title: "Expand the key, then XOR a round key",
      explanation: "AES-256 expands one 32-byte key into fifteen 16-byte round keys. XOR is reversible: combining the same round key again recovers the prior state.",
      formula: `${hex(aesTrace[0][0])} XOR ${hex(aesRoundKey[0])} = ${hex(aesTrace[1][0])}`,
      input: `state[0] = 0x${hex(aesTrace[0][0])}`,
      output: `state[0] = 0x${hex(aesTrace[1][0])}`,
    },
    {
      title: "Replace each byte through the S-box",
      explanation: "The fixed nonlinear substitution table breaks simple algebraic patterns. Every input byte selects exactly one different output byte.",
      formula: `S-box[0x${hex(aesTrace[1][0])}] = 0x${hex(aesTrace[2][0])}`,
      input: `first byte 0x${hex(aesTrace[1][0])}`,
      output: `substituted 0x${hex(aesTrace[2][0])}`,
    },
    {
      title: "Rotate each row by its row number",
      explanation: "Row 0 stays still; rows 1, 2, and 3 rotate left by 1, 2, and 3 positions. Bytes move between columns without changing their values.",
      formula: "row r → rotateLeft(row r, r)",
      input: aesTrace[2].map(hex).join(" "),
      output: aesTrace[3].map(hex).join(" "),
    },
    {
      title: "Mix each four-byte column",
      explanation: "Finite-field multiplication combines all four bytes in a column. A one-byte change now affects the whole column—this is diffusion.",
      formula: `out₀ = (02·${hex(aesTrace[3][0])}) ⊕ (03·${hex(aesTrace[3][1])}) ⊕ ${hex(aesTrace[3][2])} ⊕ ${hex(aesTrace[3][3])}`,
      input: aesTrace[3].slice(0, 4).map(hex).join(" "),
      output: aesTrace[4].slice(0, 4).map(hex).join(" "),
    },
    {
      title: "Repeat, then emit ciphertext",
      explanation: "AES-256 performs fourteen rounds. The final round omits MixColumns. A real application also uses a mode such as GCM with a unique nonce and authentication tag.",
      formula: "13 full rounds + final(SubBytes, ShiftRows, AddRoundKey)",
      input: "128-bit state + final round key",
      output: "128-bit ciphertext block",
    },
  ][animation.active];

  return (
    <section className="lab-panel">
      <SectionHeader
        eyebrow="SYMMETRIC CIPHER / AES-256"
        title="One key. Fourteen rounds."
        description="AES repeatedly substitutes, shifts, mixes, and combines data with round keys. The same secret unlocks what it locks."
        badge="SHARED SECRET"
      />
      <AesModesWorkbench message={message} />
      {depth !== "mechanics" && <>
      <div className="input-row">
        <label>
          <span>PLAINTEXT</span>
          <input value={message} maxLength={32} onChange={(event) => setMessage(event.target.value)} />
        </label>
        <div className="metric"><span>KEY SIZE</span><strong>256 bits</strong></div>
        <div className="metric"><span>ROUNDS</span><strong>14</strong></div>
      </div>
      <Pipeline stages={aesStages} active={animation.active} accent="cyan" />
      {depth !== "concept" && <DeepDive step={`ROUND VIEW / ${animation.active + 1}`} {...aesDeep} />}
      <div className="cipher-stage">
        <div>
          <span className="card-label">LIVE 4×4 STATE / COLUMN-MAJOR</span>
          <div className="byte-matrix">
            {matrix.map((value, index) => <code key={index}>{value.toString(16).padStart(2, "0")}</code>)}
          </div>
        </div>
        <div className="round-log">
          <span className="card-label">TRANSFORMATION LOG</span>
          <p className={animation.active >= 1 ? "done" : ""}>01 · XOR state with round key</p>
          <p className={animation.active >= 2 ? "done" : ""}>02 · substitute each byte via S-box</p>
          <p className={animation.active >= 3 ? "done" : ""}>03 · rotate row r left by r slots</p>
          <p className={animation.active >= 4 ? "done" : ""}>04 · multiply columns in GF(2⁸)</p>
          <small className="accuracy-note">This matrix traces one learning round. Production AES repeats the exact round structure with all expanded keys.</small>
        </div>
      </div>
      <Controls {...animation} total={aesStages.length} onToggle={animation.toggle} onStep={animation.step} onReset={animation.reset} />
      {depth === "trace" && <AesKeyExplorer />}
      </>}
    </section>
  );
}

function ChaChaLab({ depth }: { depth: Depth }) {
  const animation = useAnimation(chachaStages.length);
  const [message, setMessage] = useState("stream ciphers are fast");
  const [quarterStep, setQuarterStep] = useState(0);
  const [doubleRound, setDoubleRound] = useState(0);
  const block = useMemo(() => chachaBlockTrace(), []);
  const quarter = useMemo(() => chachaQuarterRound([0x11111111,0x01020304,0x9b8d6f43,0x01234567]), []);
  const messageBytes = Array.from(new TextEncoder().encode(message));
  const ciphertext = messageBytes.map((byte, index) => byte ^ block.keystream[index % 64]);
  const chachaDeep = [
    {
      title: "Build a 4×4 matrix of 32-bit words",
      explanation: "The state combines four fixed constants, a 256-bit key, a block counter, and a 96-bit nonce. All words are interpreted little-endian.",
      formula: "state = constants[4] ∥ key[8] ∥ counter[1] ∥ nonce[3]",
      input: "32-byte key + 12-byte nonce + counter 1",
      output: "16 × 32-bit words",
    },
    {
      title: "Mix the four columns",
      explanation: "Four quarter-rounds operate on vertical word groups. Only addition modulo 2³², XOR, and fixed rotations are used.",
      formula: "QR(0,4,8,12), QR(1,5,9,13), QR(2,6,10,14), QR(3,7,11,15)",
      input: "four state columns",
      output: "column-mixed state",
    },
    {
      title: "Mix the four diagonals",
      explanation: "The next four quarter-rounds cross column boundaries. Together, a column round and diagonal round form one double-round.",
      formula: "QR(0,5,10,15), QR(1,6,11,12), QR(2,7,8,13), QR(3,4,9,14)",
      input: "column-mixed state",
      output: "one double-round",
    },
    {
      title: "Repeat ten double-rounds",
      explanation: "Twenty rounds spread each input bit across the entire state. There are no lookup tables, which helps implementations avoid cache-timing leakage.",
      formula: "10 × (column round + diagonal round) = 20 rounds",
      input: "initial working state",
      output: "fully mixed working state",
    },
    {
      title: "Add the untouched initial state",
      explanation: "Each final working word is added to its original state word modulo 2³², then serialized little-endian into 64 keystream bytes.",
      formula: "keystreamWord[i] = working[i] + initial[i] mod 2³²",
      input: "mixed state + original state",
      output: block.keystream.slice(0, 12).map(hex).join(" ") + " …",
    },
    {
      title: "XOR the keystream with plaintext",
      explanation: "XOR encrypts and decrypts: plaintext XOR keystream gives ciphertext, while ciphertext XOR the same keystream restores plaintext. A nonce must never repeat with the same key.",
      formula: `${hex(messageBytes[0] || 0)} XOR ${hex(block.keystream[0])} = ${hex(ciphertext[0] || 0)}`,
      input: messageBytes.slice(0, 10).map(hex).join(" "),
      output: ciphertext.slice(0, 10).map(hex).join(" "),
    },
  ][animation.active];
  const roundState = block.snapshots[doubleRound];

  return (
    <section className="lab-panel">
      <SectionHeader
        eyebrow="STREAM CIPHER / RFC 8439"
        title="ChaCha20, word by word."
        description="A fast stream cipher built from addition, XOR, and rotation. Twenty rounds turn a key, nonce, and counter into a keystream that masks the message."
        badge="ARX CIPHER"
      />
      <div className="input-row">
        <label><span>PLAINTEXT</span><input value={message} maxLength={60} onChange={(event) => setMessage(event.target.value)} /></label>
        <div className="metric"><span>KEY <InfoTip>The 256-bit secret controlling the keystream. Never expose it.</InfoTip></span><strong>256 bits</strong></div>
        <div className="metric"><span>NONCE <InfoTip>A public 96-bit value that must be unique for every message under the same key.</InfoTip></span><strong>96 bits</strong></div>
      </div>
      <Pipeline stages={chachaStages} active={animation.active} accent="blue" />
      {depth !== "concept" && <DeepDive step={`CHACHA / STEP ${animation.active + 1}`} {...chachaDeep} />}
      <div className="quarter-round-lab">
        <div className="quarter-header"><span>QUARTER-ROUND MICROSCOPE</span><strong>{quarter[quarterStep].label}</strong></div>
        <div className="quarter-words">
          {["a","b","c","d"].map((word, index) => <div key={word}><span>{word}</span><code>{wordHex(quarter[quarterStep].values[index])}</code></div>)}
        </div>
        <div className="quarter-controls">
          {quarter.map((step, index) => <button className={quarterStep === index ? "active" : ""} onClick={() => setQuarterStep(index)} key={step.label}>{index === 0 ? "INPUT" : `ARX ${index}`}</button>)}
        </div>
        <p>Known test vector: <code>11111111 01020304 9b8d6f43 01234567</code> becomes <code>ea2a92f4 cb1cf8ce 4581472e 5881c4bb</code>.</p>
      </div>
      <Controls {...animation} total={chachaStages.length} onToggle={animation.toggle} onStep={animation.step} onReset={animation.reset} />
      <div className="stream-output"><span>CIPHERTEXT BYTES</span><code>{ciphertext.map(hex).join(" ")}</code></div>
      {depth === "trace" && (
        <div className="full-trace-panel chacha-full-trace">
          <div className="trace-title"><div><span>FULL TRACE / 4×4 STATE</span><h2>Inspect every double-round.</h2></div><p>Round zero is the untouched input. Each step applies one column round and one diagonal round—two ChaCha rounds.</p></div>
          <div className="round-scrubber"><label><span>DOUBLE-ROUND</span><strong>{doubleRound} / 10</strong></label><input type="range" min="0" max="10" value={doubleRound} onChange={(event) => setDoubleRound(Number(event.target.value))} /></div>
          <div className="chacha-state">
            {roundState.map((word, index) => <code className={index < 4 ? "constant" : index < 12 ? "key" : index === 12 ? "counter" : "nonce"} key={index}><small>{index}</small>{wordHex(word)}</code>)}
          </div>
          <div className="state-legend"><span>CONSTANTS</span><span>256-BIT KEY</span><span>COUNTER</span><span>96-BIT NONCE</span></div>
          <div className="key-source"><span>FINAL 64-BYTE KEYSTREAM</span><code>{block.keystream.map(hex).join(" ")}</code></div>
          <p className="trace-warning">ChaCha20 provides confidentiality. Real protocols normally use ChaCha20-Poly1305, adding an authentication tag that rejects modified ciphertext.</p>
        </div>
      )}
    </section>
  );
}

function DiffieHellmanLab({ depth }: { depth: Depth }) {
  const [alice, setAlice] = useState(6);
  const [bob, setBob] = useState(15);
  const [eveEnabled, setEveEnabled] = useState(false);
  const [authenticated, setAuthenticated] = useState(false);
  const prime = 23;
  const generator = 5;
  const modPow = (base: number, exponent: number, mod: number) => {
    let result = 1;
    for (let i = 0; i < exponent; i++) result = (result * base) % mod;
    return result;
  };
  const alicePublic = modPow(generator, alice, prime);
  const bobPublic = modPow(generator, bob, prime);
  const shared = modPow(bobPublic, alice, prime);
  const eveLeftPrivate = 9;
  const eveRightPrivate = 11;
  const eveToAlice = modPow(generator, eveLeftPrivate, prime);
  const eveToBob = modPow(generator, eveRightPrivate, prime);
  const attackWorks = eveEnabled && !authenticated;
  const aliceDerived = attackWorks ? modPow(eveToAlice, alice, prime) : shared;
  const bobDerived = attackWorks ? modPow(eveToBob, bob, prime) : shared;
  const eveWithAlice = modPow(alicePublic, eveLeftPrivate, prime);
  const eveWithBob = modPow(bobPublic, eveRightPrivate, prime);

  return (
    <section className="lab-panel">
      <SectionHeader
        eyebrow="KEY AGREEMENT / TOY NUMBERS"
        title="Agree without revealing."
        description="Alice and Bob derive the same secret across a public channel. The tiny numbers below make the math visible; real systems use enormous groups or elliptic curves."
        badge="PUBLIC CHANNEL"
      />
      <div className="play-workbench mitm-workbench">
        <div className="workbench-title"><div><span>LIVE EXPERIMENT 03</span><h2>Put Eve in the middle.</h2></div><p>Change Alice and Bob’s secrets, intercept their public values, then add authentication and watch the attack fail.</p></div>
        <div className="attack-controls">
          <button className={eveEnabled?"active danger":""} onClick={()=>setEveEnabled((value)=>!value)}>{eveEnabled?"EVE IS INTERCEPTING":"ENABLE ATTACKER"}</button>
          <button className={authenticated?"active secure":""} onClick={()=>setAuthenticated((value)=>!value)}>{authenticated?"SIGNATURES ENABLED":"ADD AUTHENTICATION"}</button>
          <span><InfoTip>Plain Diffie–Hellman agrees on a secret but does not prove who supplied a public value. Signatures bind key shares to identities.</InfoTip></span>
        </div>
        <div className={`channel-lab ${attackWorks?"under-attack":""}`}>
          <article><span>A</span><strong>ALICE</strong><label>PRIVATE a = {alice}<input type="range" min="2" max="20" value={alice} onChange={(event)=>setAlice(Number(event.target.value))} /></label><code>publishes A={alicePublic}</code></article>
          <div className="channel-wire">
            <div><span>{attackWorks?`A=${alicePublic} → Eve`:`A=${alicePublic} → Bob`}</span><i /></div>
            {eveEnabled && <aside><strong>EVE</strong><small>{authenticated?"cannot forge signatures":`replaces A with ${eveToBob}, B with ${eveToAlice}`}</small></aside>}
            <div><span>{attackWorks?`Eve → B′=${eveToAlice}`:`Alice ← B=${bobPublic}`}</span><i /></div>
          </div>
          <article><span>B</span><strong>BOB</strong><label>PRIVATE b = {bob}<input type="range" min="2" max="20" value={bob} onChange={(event)=>setBob(Number(event.target.value))} /></label><code>publishes B={bobPublic}</code></article>
        </div>
        <div className="secret-results">
          <div><span>ALICE’S SECRET <InfoTip>Alice raises the public value she received to her private exponent.</InfoTip></span><strong>{aliceDerived}</strong></div>
          {attackWorks && <div className="eve-secret"><span>EVE ↔ ALICE / EVE ↔ BOB</span><strong>{eveWithAlice} / {eveWithBob}</strong></div>}
          <div><span>BOB’S SECRET <InfoTip>Bob performs the symmetrical modular exponentiation.</InfoTip></span><strong>{bobDerived}</strong></div>
        </div>
        <div className="experiment-score">
          <div><span>ATTACKER</span><strong>{eveEnabled?"ON CHANNEL":"ABSENT"}</strong></div>
          <div><span>AUTHENTICATION</span><strong>{authenticated?"SIGNED KEY SHARES":"NONE"}</strong></div>
          <div className={eveEnabled&&authenticated?"complete":attackWorks?"failed":""}><span>RESULT</span><strong>{attackWorks?"ALICE ≠ BOB — EVE CAN RELAY":eveEnabled&&authenticated?"FORGED KEY SHARE REJECTED ✓":"ALICE = BOB"}</strong></div>
        </div>
      </div>
      {depth !== "mechanics" && <>
      <div className="dh-stage">
        <article className="person-card alice">
          <span className="avatar">A</span>
          <h3>Alice</h3>
          <label>PRIVATE NUMBER <input type="range" min="2" max="20" value={alice} onChange={(e) => setAlice(Number(e.target.value))} /></label>
          <code>a = {alice}</code>
          <strong>PUBLIC A = {generator}^{alice} mod {prime} = {alicePublic}</strong>
        </article>
        <div className="exchange">
          <span>A = {alicePublic}</span>
          <div className="exchange-line to-right">·························›</div>
          <p>Eve sees these values</p>
          <div className="exchange-line to-left">‹·························</div>
          <span>B = {bobPublic}</span>
        </div>
        <article className="person-card bob">
          <span className="avatar">B</span>
          <h3>Bob</h3>
          <label>PRIVATE NUMBER <input type="range" min="2" max="20" value={bob} onChange={(e) => setBob(Number(e.target.value))} /></label>
          <code>b = {bob}</code>
          <strong>PUBLIC B = {generator}^{bob} mod {prime} = {bobPublic}</strong>
        </article>
      </div>
      <div className="shared-secret">
        <span>ALICE COMPUTES Bᵃ mod p</span>
        <strong>{shared}</strong>
        <span>BOB COMPUTES Aᵇ mod p</span>
        <p>✓ SHARED SECRET MATCH</p>
      </div>
      {depth !== "concept" && <div className="math-trace">
        <span className="card-label">FOLLOW THE MODULAR ARITHMETIC</span>
        <div>
          <article><small>PUBLIC SETUP</small><code>prime p = {prime}<br />generator g = {generator}</code><p>Everyone—including an eavesdropper—may know these values.</p></article>
          <article><small>ALICE PUBLISHES</small><code>A = gᵃ mod p<br />A = {generator}^{alice} mod {prime} = {alicePublic}</code><p>The remainder is public; exponent a remains private.</p></article>
          <article><small>BOB PUBLISHES</small><code>B = gᵇ mod p<br />B = {generator}^{bob} mod {prime} = {bobPublic}</code><p>The remainder is public; exponent b remains private.</p></article>
          <article><small>SAME DESTINATION</small><code>Bᵃ mod p = {bobPublic}^{alice} mod {prime} = {shared}<br />Aᵇ mod p = {alicePublic}^{bob} mod {prime} = {shared}</code><p>Both equal gᵃᵇ mod p without sending the secret itself.</p></article>
        </div>
      </div>}
      </>}
    </section>
  );
}

function RsaLab({ depth }: { depth: Depth }) {
  const animation = useAnimation(signaturesStages.length);
  const [tampered, setTampered] = useState(false);
  const signatureDeep = [
    {
      title: "Freeze the exact message bytes",
      explanation: "A digital signature covers an exact byte sequence—not its general meaning. Changing 0.25 to 2.50 changes the signed data.",
      formula: "m = UTF-8('Transfer 0.25 BTC …')",
      input: "human-readable instruction",
      output: "exact message bytes",
    },
    {
      title: "Hash the message first",
      explanation: "Signing a fixed-size digest is efficient and binds the signature to every byte of the message. Any edit produces a different digest.",
      formula: "z = SHA-256(m)",
      input: tampered ? "changed message bytes" : "original message bytes",
      output: tampered ? "H′(m) ≠ original digest" : "32-byte digest z",
    },
    {
      title: "Use the private key to create proof",
      explanation: "With RSA, a padded digest is raised to private exponent d modulo n. ECDSA instead combines the digest with an elliptic-curve private scalar and a fresh nonce.",
      formula: "RSA-PSS: s = encode(z, salt)ᵈ mod n",
      input: "digest z + private key d",
      output: "signature s",
    },
    {
      title: "Attach the signature, not the secret",
      explanation: "The signature can travel beside the message. The private key never leaves its owner; only the mathematical proof does.",
      formula: "signed object = message ∥ algorithm ID ∥ signature",
      input: "m + s",
      output: "portable signed payload",
    },
    {
      title: "Recompute using the public key",
      explanation: "The verifier hashes the received message independently and checks the signature using public exponent e and modulus n.",
      formula: "verify: decode(sᵉ mod n) ?= SHA-256(received m)",
      input: "received m + signature s + public key",
      output: tampered ? "two different digests" : "matching digest values",
    },
    {
      title: tampered ? "Reject the altered message" : "Accept authenticity and integrity",
      explanation: tampered
        ? "The signature still describes the old digest, but the edited message produces a new one. Verification fails."
        : "A match proves that the holder of the private key signed these exact bytes and that they were not changed afterward.",
      formula: tampered ? "expected digest ≠ received digest → INVALID" : "expected digest = received digest → VALID",
      input: "verification result",
      output: tampered ? "REJECT" : "ACCEPT",
    },
  ][animation.active];
  return (
    <section className="lab-panel">
      <SectionHeader
        eyebrow="DIGITAL SIGNATURES / RSA + ECDSA"
        title="Prove who signed it."
        description="A signature binds a private key to a message digest. Anyone with the public key can verify authenticity and integrity."
        badge={tampered ? "VERIFICATION FAILED" : "SIGNATURE VALID"}
      />
      <Pipeline stages={signaturesStages} active={animation.active} accent="pink" />
      {depth !== "concept" && <DeepDive step={`SIGNATURE STEP ${animation.active + 1}`} {...signatureDeep} />}
      <div className="signature-demo">
        <div className="signed-document">
          <span className="card-label">SIGNED PAYLOAD</span>
          <p>Transfer 0.25 BTC to bc1q…9r2k</p>
          {tampered && <ins>Transfer 2.50 BTC to bc1q…9r2k</ins>}
          <code>sig: 3045 0220 4f8a…9c12</code>
        </div>
        <div className={`verification-seal ${tampered ? "invalid" : ""}`}>
          <span>{tampered ? "×" : "✓"}</span>
          <strong>{tampered ? "DIGEST MISMATCH" : "MATHEMATICALLY VALID"}</strong>
          <small>{tampered ? "Message changed after signing" : "Signed by matching private key"}</small>
        </div>
      </div>
      <div className="controls">
        <button className="primary-button" onClick={() => setTampered((value) => !value)}>
          {tampered ? "RESTORE MESSAGE" : "TAMPER WITH MESSAGE"}
        </button>
        <button className="ghost-button" onClick={animation.step}>TRACE NEXT STEP →</button>
      </div>
      {depth === "trace" && <RsaKeyExplorer />}
    </section>
  );
}

function EcdsaLab({ depth }: { depth: Depth }) {
  const animation = useAnimation(ecdsaStages.length);
  const [privateKey, setPrivateKey] = useState(7);
  const [nonce, setNonce] = useState(3);
  const [hashValue, setHashValue] = useState(9);
  const generator: CurvePoint = { x: 5, y: 1 };
  const order = 19;
  const publicPoint = multiplyCurvePoint(privateKey, generator);
  const noncePoint = multiplyCurvePoint(nonce, generator);
  const r = noncePoint ? modulo(noncePoint.x, order) : 0;
  const s = modulo(inverseMod(nonce, order) * (hashValue + r * privateKey), order);
  const w = s ? inverseMod(s, order) : 0;
  const u1 = modulo(hashValue * w, order);
  const u2 = modulo(r * w, order);
  const verificationPoint = addCurvePoints(multiplyCurvePoint(u1, generator), multiplyCurvePoint(u2, publicPoint));
  const valid = Boolean(r && s && verificationPoint && modulo(verificationPoint.x, order) === r);
  const curvePoints = Array.from({ length: 17 }, (_, x) =>
    Array.from({ length: 17 }, (_, y) => modulo(y * y - (x * x * x + 2 * x + 2), 17) === 0 ? { x, y } : null)
  ).flat().filter(Boolean) as Array<{x:number;y:number}>;
  const signWithHash = (z: number) => modulo(inverseMod(nonce, order) * (z + r * privateKey), order);
  const z1 = hashValue;
  const z2 = modulo(hashValue + 3, order);
  const s1 = signWithHash(z1);
  const s2 = signWithHash(z2);
  const recoveredNonce = modulo((z1 - z2) * inverseMod(s1 - s2, order), order);
  const recoveredKey = r ? modulo((s1 * recoveredNonce - z1) * inverseMod(r, order), order) : 0;
  const ecdsaDeep = [
    { title: "Choose a private scalar", explanation: "The private key is an integer d between 1 and the subgroup order n−1. It is never sent across the network.", formula: `1 ≤ d = ${privateKey} < n = ${order}`, input: "secure random scalar", output: `d = ${privateKey}` },
    { title: "Multiply the generator point", explanation: "Repeated point addition produces public point Q. Knowing G and Q does not reveal d on a real, enormous curve—the elliptic-curve discrete logarithm problem.", formula: `Q = dG = ${privateKey} × (5,1)`, input: "d + public generator G", output: publicPoint ? `Q = (${publicPoint.x}, ${publicPoint.y})` : "point at infinity" },
    { title: "Turn the message hash into an integer", explanation: "ECDSA signs a truncated integer derived from the message digest. Any message edit creates a different z.", formula: `z = bitsToInteger(SHA-256(message)) mod ${order}`, input: "message bytes", output: `toy z = ${hashValue}` },
    { title: "Create a one-use nonce point", explanation: "A fresh secret nonce k is required for every signature. The x-coordinate of R becomes r.", formula: `R = kG; r = x(R) mod n`, input: `k = ${nonce}`, output: noncePoint ? `R = (${noncePoint.x}, ${noncePoint.y}); r = ${r}` : "invalid nonce point" },
    { title: "Combine hash, key, and nonce", explanation: "The second scalar s binds the hash to the private key. The signature is only the pair (r,s); neither d nor k is included.", formula: `s = k⁻¹(z + r·d) mod n = ${inverseMod(nonce, order)}(${hashValue} + ${r}·${privateKey}) mod ${order}`, input: `z=${hashValue}, d=${privateKey}, k=${nonce}`, output: `signature = (${r}, ${s})` },
    { title: "Reconstruct a verification point", explanation: "The verifier combines the hash, signature, generator, and public key. A valid signature recreates a point whose x-coordinate matches r.", formula: `X = (z·s⁻¹)G + (r·s⁻¹)Q; x(X) mod n ?= r`, input: `u₁=${u1}, u₂=${u2}`, output: verificationPoint ? `X=(${verificationPoint.x},${verificationPoint.y}); ${modulo(verificationPoint.x, order)} ${valid ? "=" : "≠"} ${r}` : "point at infinity" },
  ][animation.active];

  return (
    <section className="lab-panel">
      <SectionHeader
        eyebrow="ELLIPTIC-CURVE SIGNATURE / TOY CURVE"
        title="ECDSA, point by point."
        description="Sign a message with scalar multiplication on an elliptic curve, then rebuild the proof using only the public point. Tiny numbers make the geometry visible."
        badge={valid ? "SIGNATURE VALID" : "INVALID PARAMETERS"}
      />
      <div className="ecdsa-controls">
        <label><span>PRIVATE KEY d <InfoTip>A secret scalar multiplied by the public generator point to create the public key.</InfoTip></span><input type="range" min="1" max="18" value={privateKey} onChange={(event) => setPrivateKey(Number(event.target.value))} /><strong>{privateKey}</strong></label>
        <label><span>ONE-USE NONCE k <InfoTip>A secret per-signature scalar. Reusing it across two messages can reveal the private key.</InfoTip></span><input type="range" min="1" max="18" value={nonce} onChange={(event) => setNonce(Number(event.target.value))} /><strong>{nonce}</strong></label>
        <label><span>MESSAGE HASH z <InfoTip>The message digest interpreted as an integer for the signature equation.</InfoTip></span><input type="range" min="1" max="18" value={hashValue} onChange={(event) => setHashValue(Number(event.target.value))} /><strong>{hashValue}</strong></label>
      </div>
      <Pipeline stages={ecdsaStages} active={animation.active} />
      {depth !== "concept" && <DeepDive step={`ECDSA / STEP ${animation.active + 1}`} {...ecdsaDeep} />}
      <div className="curve-workbench">
        <div className="curve-plane">
          <span className="plane-label">y² = x³ + 2x + 2 mod 17</span>
          {curvePoints.map((point) => {
            const labels = [
              point.x === generator?.x && point.y === generator?.y ? "G" : "",
              point.x === publicPoint?.x && point.y === publicPoint?.y ? "Q" : "",
              point.x === noncePoint?.x && point.y === noncePoint?.y ? "R" : "",
              point.x === verificationPoint?.x && point.y === verificationPoint?.y ? "X" : "",
            ].filter(Boolean).join("");
            return <i className={labels ? "highlight" : ""} style={{ left: `${(point.x / 16) * 88 + 6}%`, bottom: `${(point.y / 16) * 88 + 6}%` }} key={`${point.x}-${point.y}`}><b>{labels || "·"}</b><small>{point.x},{point.y}</small></i>;
          })}
        </div>
        <div className="signature-ledger">
          <div><span>CURVE</span><code>p=17, a=2, b=2<br />G=(5,1), n=19</code></div>
          <div><span>KEYPAIR</span><code>d={privateKey}<br />Q={publicPoint ? `(${publicPoint.x},${publicPoint.y})` : "∞"}</code></div>
          <div><span>SIGNATURE</span><code>r={r}<br />s={s}</code></div>
          <div className={valid ? "valid" : "invalid"}><span>VERIFICATION</span><strong>{valid ? "x(X) mod n = r ✓" : "REJECT"}</strong></div>
        </div>
      </div>
      <Controls {...animation} total={ecdsaStages.length} onToggle={animation.toggle} onStep={animation.step} onReset={animation.reset} />
      {depth === "trace" && (
        <div className="full-trace-panel nonce-reuse">
          <div className="trace-title"><div><span>FULL TRACE / FAILURE MODE</span><h2>Reuse k, lose d.</h2></div><p>Two different message hashes signed with the same nonce share r. Simple modular algebra then recovers both the nonce and private key.</p></div>
          <div className="reuse-equations">
            <div><span>SIGNATURE 1</span><code>z₁={z1}<br />(r,s₁)=({r},{s1})</code></div><div><span>SIGNATURE 2 / SAME k</span><code>z₂={z2}<br />(r,s₂)=({r},{s2})</code></div>
            <div><span>RECOVER NONCE</span><code>k=(z₁−z₂)(s₁−s₂)⁻¹ mod n<br /><strong>k={recoveredNonce}</strong></code></div><div><span>RECOVER PRIVATE KEY</span><code>d=(s₁k−z₁)r⁻¹ mod n<br /><strong>d={recoveredKey} ✓</strong></code></div>
          </div>
          <p className="trace-warning">Real ECDSA uses deterministic RFC 6979 nonces or a cryptographically secure generator. This tiny-curve demonstration contains no real keys.</p>
        </div>
      )}
    </section>
  );
}

function GpgLab({ depth }: { depth: Depth }) {
  const animation = useAnimation(gpgStages.length);
  const [mode, setMode] = useState<"encrypt" | "decrypt">("encrypt");
  const stages = mode === "encrypt" ? gpgStages : [...gpgStages].reverse();
  const encryptDeep = [
    {
      title: "Start with literal message bytes",
      explanation: "OpenPGP packages the message with metadata such as filename and timestamp. Optional signing happens before encryption.",
      formula: "literal packet = metadata ∥ UTF-8(message)",
      input: "readable message",
      output: "OpenPGP literal-data packet",
    },
    {
      title: "Compress repeated structure",
      explanation: "Compression reduces size and removes visible repetition before encryption. Modern implementations commonly support ZIP, ZLIB, or BZip2.",
      formula: "C = Compress(literal packet)",
      input: "literal-data packet",
      output: "compressed packet C",
    },
    {
      title: "Generate a fresh random session key",
      explanation: "A cryptographically secure random generator creates a one-message symmetric key. Reusing a key and nonce pair would be dangerous.",
      formula: "Ksession ← CSPRNG(256 bits)",
      input: "secure randomness",
      output: "one-time 256-bit session key",
    },
    {
      title: "Encrypt the message symmetrically",
      explanation: "A symmetric cipher handles the potentially large message efficiently and adds integrity protection so modifications are detected.",
      formula: "body = AuthenticatedEncrypt(Ksession, C)",
      input: "session key + compressed data",
      output: "encrypted data packet",
    },
    {
      title: "Encrypt only the session key asymmetrically",
      explanation: "The recipient’s public key wraps the small session key. Only the recipient’s private key can unwrap it; bulk data stays under the faster symmetric cipher.",
      formula: "wrappedKey = PublicKeyEncrypt(recipientPublicKey, Ksession)",
      input: "recipient public key + session key",
      output: "PKESK packet",
    },
    {
      title: "Encode binary packets as portable text",
      explanation: "ASCII armor uses Base64 plus headers and a checksum. It is encoding—not additional encryption—and survives email and text-only channels.",
      formula: "armor = Header ∥ Base64(packets) ∥ checksum ∥ Footer",
      input: "binary OpenPGP packets",
      output: "-----BEGIN PGP MESSAGE-----",
    },
  ];
  const decryptDeep = [...encryptDeep].reverse().map((item, index) => ({
    ...item,
    title: [
      "Decode the ASCII armor",
      "Unwrap the session key",
      "Authenticate and decrypt the body",
      "Recover the session parameters",
      "Decompress the literal packet",
      "Return the original message",
    ][index],
    explanation: [
      "Base64 decoding restores the binary packet stream and checks the armor checksum. No private key is needed yet.",
      "The recipient’s private key decrypts the PKESK packet, recovering the one-message symmetric key.",
      "The recovered session key decrypts the data and verifies its integrity tag. A modification stops the process.",
      "OpenPGP packet metadata identifies the symmetric algorithm and the protected payload format.",
      "The receiver reverses compression to recover the literal-data packet and its metadata.",
      "The final literal bytes decode back into the exact original text. If signed, signature verification is a separate step.",
    ][index],
    formula: [
      "packets = Base64Decode(armor)",
      "Ksession = PrivateKeyDecrypt(recipientPrivateKey, wrappedKey)",
      "C = AuthenticatedDecrypt(Ksession, body)",
      "parse algorithm ID + packet fields",
      "literal packet = Decompress(C)",
      "message = UTF-8Decode(literal bytes)",
    ][index],
    input: [
      "-----BEGIN PGP MESSAGE-----",
      "PKESK packet + recipient private key",
      "encrypted data packet + session key",
      "decrypted OpenPGP packet stream",
      "compressed literal-data packet",
      "literal bytes",
    ][index],
    output: [
      "binary OpenPGP packets",
      "one-message session key",
      "authenticated compressed data",
      "algorithm + packet fields",
      "literal-data packet",
      "readable original message",
    ][index],
  }));
  const gpgDeep = (mode === "encrypt" ? encryptDeep : decryptDeep)[animation.active];
  return (
    <section className="lab-panel">
      <SectionHeader
        eyebrow="HYBRID CRYPTOGRAPHY / OPENPGP"
        title="The GPG envelope."
        description="GPG combines fast symmetric encryption with public-key cryptography. The message gets a fresh session key; the recipient’s public key protects that key."
        badge="HYBRID SYSTEM"
      />
      <div className="mode-switch" role="group" aria-label="GPG direction">
        <button className={mode === "encrypt" ? "active" : ""} onClick={() => { setMode("encrypt"); animation.reset(); }}>ENCRYPT</button>
        <button className={mode === "decrypt" ? "active" : ""} onClick={() => { setMode("decrypt"); animation.reset(); }}>DECRYPT</button>
      </div>
      <Pipeline stages={stages} active={animation.active} accent="orange" />
      {depth !== "concept" && <DeepDive step={`${mode.toUpperCase()} / STEP ${animation.active + 1}`} {...gpgDeep} />}
      <div className="gpg-packet">
        <div><span>PKESK</span><strong>Encrypted session key</strong><code>packet tag 1 · RSA / ECDH</code></div>
        <div><span>SEIPD</span><strong>Encrypted message body</strong><code>packet tag 18 · AES-256</code></div>
        <div><span>MDC</span><strong>Integrity protection</strong><code>tamper detection</code></div>
      </div>
      <Controls {...animation} total={stages.length} onToggle={animation.toggle} onStep={animation.step} onReset={animation.reset} />
    </section>
  );
}

function TlsLab({ depth }: { depth: Depth }) {
  const animation = useAnimation(tlsStages.length);
  const [transcriptHashes, setTranscriptHashes] = useState<string[]>([]);
  useEffect(() => {
    let current = true;
    const messages = [
      "ClientHello{TLS1.3,X25519,AESGCM,ChaCha20}",
      "ServerHello{TLS1.3,X25519,AESGCM}",
      "EncryptedExtensions",
      "Certificate|CertificateVerify",
      "ServerFinished",
      "ClientFinished",
      "ApplicationData",
    ];
    Promise.all(messages.map((_, index) => digest(messages.slice(0, index + 1).join("|")))).then((values) => current && setTranscriptHashes(values));
    return () => { current = false; };
  }, []);
  const tlsDeep = [
    { title: "Offer capabilities and an ephemeral key", explanation: "The client sends supported TLS versions, cipher suites, extensions, random bytes, and an ephemeral ECDHE public key share. No application data is secure yet.", formula: "ClientHello = versions ∥ suites ∥ extensions ∥ key_share(gᵃ)", input: "browser capabilities + fresh scalar a", output: "public ClientHello bytes" },
    { title: "Select parameters and answer with a key share", explanation: "The server chooses TLS 1.3, a cipher suite, and a compatible group, then sends its ephemeral public key. After ServerHello, the remaining handshake is encrypted.", formula: "ServerHello = selected_suite ∥ key_share(gᵇ)", input: "server choice + fresh scalar b", output: "public ServerHello bytes" },
    { title: "Derive the same ephemeral secret", explanation: "Each side combines its private scalar with the other side’s public point. The resulting ECDHE secret is never transmitted and gives forward secrecy.", formula: "client: a(gᵇ) = server: b(gᵃ) = gᵃᵇ", input: "own private scalar + peer key share", output: "shared ECDHE secret" },
    { title: "Feed secrets and transcript into HKDF", explanation: "HKDF-Extract concentrates entropy; HKDF-Expand-Label creates separate client/server handshake keys. The transcript hash binds keys to everything negotiated so far.", formula: "c_hs_traffic = Derive-Secret(HandshakeSecret, 'c hs traffic', Hash(transcript))", input: "ECDHE secret + transcript hash", output: "direction-specific handshake keys" },
    { title: "Authenticate the server identity", explanation: "The certificate connects a public key to the hostname. CertificateVerify signs the handshake transcript, proving possession of the matching private key.", formula: "Verify(certPublicKey, signature, Hash(handshake context))", input: "certificate chain + transcript signature", output: "authenticated server identity" },
    { title: "MAC the entire handshake transcript", explanation: "Each Finished message authenticates every handshake byte with a key derived from the traffic secret. A downgrade or edit produces a different verification value.", formula: "verify_data = HMAC(finished_key, Hash(transcript))", input: "finished key + current transcript", output: "peer-confirmed handshake" },
    { title: "Switch to application traffic secrets", explanation: "Fresh client and server application keys protect records with an AEAD cipher. Sequence numbers create unique nonces; authentication tags reject modifications.", formula: "record = AEAD_Encrypt(key, nonce(sequence), plaintext, header)", input: "HTTP bytes + application key", output: "encrypted TLS record + tag" },
  ][animation.active];
  const flights = [
    { from: "client", label: "ClientHello", detail: "TLS 1.3 · X25519 key share · SNI" },
    { from: "server", label: "ServerHello", detail: "AES-128-GCM · X25519 key share" },
    { from: "both", label: "ECDHE secret", detail: "never crosses the wire" },
    { from: "both", label: "Handshake keys", detail: "HKDF + transcript hash" },
    { from: "server", label: "Certificate + Verify", detail: "identity + transcript signature" },
    { from: "both", label: "Finished", detail: "transcript MAC in both directions" },
    { from: "both", label: "Application data", detail: "AEAD-encrypted records" },
  ];
  return (
    <section className="lab-panel">
      <SectionHeader
        eyebrow="SECURE CHANNEL / TLS 1.3"
        title="A secure web connection."
        description="Watch a browser and server agree on keys, authenticate the hostname, verify the entire transcript, and finally protect application records."
        badge="RFC 8446"
      />
      <Pipeline stages={tlsStages} active={animation.active} accent="cyan" />
      {depth !== "concept" && <DeepDive step={`HANDSHAKE / STEP ${animation.active + 1}`} {...tlsDeep} />}
      <div className="tls-handshake">
        <div className="endpoint client"><span>C</span><strong>CLIENT</strong><small>browser</small></div>
        <div className="flight-stack">
          {flights.map((flight, index) => (
            <div className={`${flight.from} ${index <= animation.active ? "active" : ""}`} key={flight.label}>
              <span>{flight.from === "client" ? "→" : flight.from === "server" ? "←" : "↔"}</span>
              <strong>{flight.label}</strong><small>{flight.detail}</small>
            </div>
          ))}
        </div>
        <div className="endpoint server"><span>S</span><strong>SERVER</strong><small>example.com</small></div>
      </div>
      <div className="tls-state">
        <div><span>VISIBLE TO NETWORK</span><strong>{animation.active < 1 ? "ClientHello" : animation.active === 1 ? "ClientHello + ServerHello" : "record sizes + timing"}</strong></div>
        <div><span>ENCRYPTION STATE</span><strong>{animation.active < 2 ? "plaintext handshake" : animation.active < 6 ? "handshake keys active" : "application keys active"}</strong></div>
        <div><span>TRANSCRIPT HASH <InfoTip>A running hash of handshake messages. It binds keys and authentication to the exact negotiation.</InfoTip></span><code>{shortHex(transcriptHashes[animation.active] || "", 18)}</code></div>
      </div>
      <Controls {...animation} total={tlsStages.length} onToggle={animation.toggle} onStep={animation.step} onReset={animation.reset} />
      {depth === "trace" && (
        <div className="full-trace-panel tls-key-schedule">
          <div className="trace-title"><div><span>FULL TRACE / HKDF KEY SCHEDULE</span><h2>One handshake, many keys.</h2></div><p>TLS never uses the raw ECDHE secret directly. HKDF creates isolated secrets for each phase, direction, and purpose.</p></div>
          <div className="secret-tree">
            <article><span>PSK OR ZEROS</span><code>HKDF-Extract</code><strong>EARLY SECRET</strong><small>0-RTT and binder branch</small></article>
            <b>↓ Derive-Secret("derived")</b>
            <article><span>+ ECDHE SHARED SECRET</span><code>HKDF-Extract</code><strong>HANDSHAKE SECRET</strong><small>fresh connection entropy</small></article>
            <div className="secret-split"><article><span>"c hs traffic"</span><strong>CLIENT HANDSHAKE TRAFFIC SECRET</strong></article><article><span>"s hs traffic"</span><strong>SERVER HANDSHAKE TRAFFIC SECRET</strong></article></div>
            <b>↓ Derive-Secret("derived") + zeros</b>
            <article><span>HKDF-Extract</span><code>with transcript hash</code><strong>MASTER SECRET</strong><small>root of post-handshake keys</small></article>
            <div className="secret-split"><article><span>"c ap traffic"</span><strong>CLIENT APPLICATION SECRET</strong></article><article><span>"s ap traffic"</span><strong>SERVER APPLICATION SECRET</strong></article></div>
          </div>
          <div className="tls-record">
            <span className="card-label">AEAD RECORD PROTECTION</span>
            <div><code>nonce = static_iv XOR padded_sequence_number</code><b>+</b><code>ciphertext, tag = AEAD(key, nonce, plaintext, record_header)</code></div>
          </div>
          <p className="trace-warning">The lab shows a normal one-round-trip TLS 1.3 handshake. Resumption, 0-RTT, HelloRetryRequest, client certificates, and key updates add branches to this schedule.</p>
        </div>
      )}
    </section>
  );
}

function BitcoinBlockWorkbench() {
  const [transactions, setTransactions] = useState([
    "coinbase → miner : 3.125 BTC",
    "alice → bob : 0.420 BTC",
    "carol → dan : 1.050 BTC",
    "eve → frank : 0.080 BTC",
  ]);
  const [tree, setTree] = useState<{leaves:string[];root:string}>({leaves:[],root:""});
  const [baselineRoot, setBaselineRoot] = useState("");
  useEffect(() => {
    let current = true;
    buildMerkleRoot(transactions).then((value) => {
      if (!current) return;
      setTree(value);
      setBaselineRoot((existing)=>existing || value.root);
    });
    return () => { current = false; };
  }, [transactions]);
  const updateTransaction = (index:number, value:string) => setTransactions((items)=>items.map((item,itemIndex)=>itemIndex===index?value:item));
  const move = (index:number, direction:-1|1) => {
    const target=index+direction;
    if(target<0||target>=transactions.length)return;
    setTransactions((items)=>{const next=[...items];[next[index],next[target]]=[next[target],next[index]];return next});
  };
  const changed = Boolean(tree.root && baselineRoot && tree.root !== baselineRoot);
  return (
    <div className="play-workbench block-builder-workbench">
      <div className="workbench-title"><div><span>LIVE EXPERIMENT 04</span><h2>Build the candidate block.</h2></div><p>Edit or reorder transactions. Every change recalculates transaction IDs and the double-SHA-256 Merkle root that miners place in the block header.</p></div>
      <div className="transaction-builder">
        <div className="transaction-list">
          <span className="card-label">ORDERED TRANSACTIONS <InfoTip>A Bitcoin block commits to both transaction contents and their order.</InfoTip></span>
          {transactions.map((transaction,index)=><article key={index}><span>TX {index}</span><input value={transaction} onChange={(event)=>updateTransaction(index,event.target.value)} /><div><button disabled={index===0} onClick={()=>move(index,-1)}>↑</button><button disabled={index===transactions.length-1} onClick={()=>move(index,1)}>↓</button></div></article>)}
          <button className="add-transaction" disabled={transactions.length>=6} onClick={()=>setTransactions((items)=>[...items,`new sender → recipient : 0.010 BTC`])}>＋ ADD TRANSACTION</button>
        </div>
        <div className="merkle-live">
          <span className="card-label">LIVE MERKLE COMMITMENT <InfoTip>Transaction IDs are paired and double-hashed repeatedly. An odd final item is duplicated at that level.</InfoTip></span>
          <div className="leaf-chips">{tree.leaves.map((leaf,index)=><code key={index}>TX{index}<small>{shortHex(leaf,8)}</small></code>)}</div>
          <b>pair + SHA-256d ↑</b>
          <div className="live-root"><span>MERKLE ROOT</span><code>{shortHex(tree.root,20)}</code></div>
        </div>
      </div>
      <div className="experiment-score">
        <div><span>TRANSACTIONS</span><strong>{transactions.length}</strong></div>
        <div><span>HEADER COMMITMENT <InfoTip>The header stores only the Merkle root, not the full transactions.</InfoTip></span><strong>{shortHex(tree.root,10)}</strong></div>
        <div className={changed?"complete":""}><span>CHALLENGE</span><strong>{changed?"ROOT CHANGED ✓":"EDIT OR REORDER A TRANSACTION"}</strong></div>
      </div>
    </div>
  );
}

function BitcoinLab({ depth }: { depth: Depth }) {
  const [difficulty, setDifficulty] = useState(2);
  const [nonce, setNonce] = useState(0);
  const [attempts, setAttempts] = useState(0);
  const [firstHash, setFirstHash] = useState("");
  const [currentHash, setCurrentHash] = useState("");
  const [winner, setWinner] = useState("");
  const [mining, setMining] = useState(false);
  const miningRef = useRef(false);
  const nonceRef = useRef(0);
  const attemptsRef = useRef(0);
  const header = "000000000000000000021f4d|merkle:e3b0c442|time:1722463200";

  const stop = useCallback(() => {
    miningRef.current = false;
    setMining(false);
  }, []);

  const reset = useCallback(() => {
    stop();
    nonceRef.current = 0;
    attemptsRef.current = 0;
    setNonce(0);
    setAttempts(0);
    setFirstHash("");
    setCurrentHash("");
    setWinner("");
  }, [stop]);

  useEffect(() => reset(), [difficulty, reset]);
  useEffect(() => () => { miningRef.current = false; }, []);

  const mine = useCallback(async () => {
    if (miningRef.current) {
      stop();
      return;
    }
    miningRef.current = true;
    setMining(true);
    setWinner("");
    const target = "0".repeat(difficulty);

    const batch = async () => {
      for (let i = 0; i < 18 && miningRef.current; i++) {
        const candidate = nonceRef.current++;
        const hashPair = await doubleDigestTrace(`${header}|nonce:${candidate}`);
        const hash = hashPair.second;
        attemptsRef.current += 1;
        if (attemptsRef.current % 6 === 0) {
          setNonce(candidate);
          setAttempts(attemptsRef.current);
          setFirstHash(hashPair.first);
          setCurrentHash(hash);
        }
        if (hash.startsWith(target)) {
          setNonce(candidate);
          setAttempts(attemptsRef.current);
          setFirstHash(hashPair.first);
          setCurrentHash(hash);
          setWinner(hash);
          stop();
          return;
        }
      }
      if (miningRef.current) window.setTimeout(batch, 0);
    };
    batch();
  }, [difficulty, stop]);

  return (
    <section className="lab-panel bitcoin-lab">
      <SectionHeader
        eyebrow="BITCOIN / PROOF OF WORK"
        title="Mine a block."
        description="Miners vary a nonce and double-hash the block header until the result falls below a network target. Finding it is hard; checking it is easy."
        badge="SHA-256d"
      />
      <BitcoinBlockWorkbench />
      <div className="bitcoin-grid">
        <div className="block-card">
          <div className="block-top">
            <span className="btc-mark">₿</span>
            <div><span>CANDIDATE BLOCK</span><strong># 852,104</strong></div>
            <span className={`status-light ${mining ? "pulse" : winner ? "won" : ""}`} />
          </div>
          <dl>
            <div><dt>VERSION</dt><dd>0x20000000</dd></div>
            <div><dt>PREVIOUS HASH</dt><dd>000000…21f4d</dd></div>
            <div><dt>MERKLE ROOT <InfoTip>A single hash committing the block header to every ordered transaction.</InfoTip></dt><dd>live above</dd></div>
            <div><dt>TIMESTAMP</dt><dd>1722463200</dd></div>
            <div><dt>NONCE <InfoTip>A 32-bit field miners vary to produce a different block-header hash.</InfoTip></dt><dd className="nonce">{nonce.toLocaleString()}</dd></div>
          </dl>
        </div>
        <div className="mining-machine">
          <div className="hash-flow">
            <div><span>80-BYTE HEADER</span><code>{shortHex(header, 22)}</code></div>
            <b>SHA-256</b>
            <b>SHA-256</b>
            <div className={winner ? "hash-winner" : ""}><span>BLOCK HASH</span><code>{shortHex(currentHash, 22)}</code></div>
          </div>
          <div className="target-meter">
            <span>DEMO TARGET <InfoTip>The maximum numeric hash accepted by this experiment. More leading zeroes make success rarer.</InfoTip></span>
            <code>{"0".repeat(difficulty)}{"f".repeat(12 - difficulty)}…</code>
            <i style={{ width: `${Math.max(10, 100 - difficulty * 18)}%` }} />
          </div>
          {depth !== "concept" && <div className="pow-trace">
            <div><span>01 · CHANGE HEADER</span><code>nonce = {nonce.toLocaleString()} → last 4 bytes differ</code></div>
            <div><span>02 · FIRST PASS</span><code>SHA-256(header) = {shortHex(firstHash, 18)}</code></div>
            <div><span>03 · SECOND PASS</span><code>SHA-256(first hash bytes) = {shortHex(currentHash, 18)}</code></div>
            <div><span>04 · COMPARE AS NUMBER</span><code>{currentHash ? `${currentHash.slice(0, difficulty + 2)}… ${currentHash.startsWith("0".repeat(difficulty)) ? "≤" : ">"} ${"0".repeat(difficulty)}ff…` : "hash ≤ target ?"}</code></div>
          </div>}
          <label className="difficulty">
            <span>DIFFICULTY <InfoTip>This demo translates difficulty into required leading hexadecimal zeroes; Bitcoin uses a full 256-bit target.</InfoTip><strong>{difficulty}</strong></span>
            <input type="range" min="1" max="4" value={difficulty} onChange={(e) => setDifficulty(Number(e.target.value))} />
            <small>Require {difficulty} leading hexadecimal zero{difficulty > 1 ? "es" : ""}. This is intentionally tiny.</small>
          </label>
        </div>
      </div>
      <div className={`mining-console ${winner ? "success" : ""}`}>
        <div><span>ATTEMPTS</span><strong>{attempts.toLocaleString()}</strong></div>
        <div><span>CURRENT NONCE</span><strong>{nonce.toLocaleString()}</strong></div>
        <div><span>RESULT</span><strong>{winner ? "VALID BLOCK FOUND" : mining ? "SEARCHING…" : "READY"}</strong></div>
        <button className="bitcoin-button" onClick={mine}>{mining ? "STOP MINER" : winner ? "MINE AGAIN" : "START MINING"}</button>
        <button className="text-button" onClick={reset}>RESET</button>
      </div>
      {winner && <div className="winning-hash"><span>✓ HASH BELOW TARGET</span><code>{winner}</code></div>}
      <div className="bitcoin-notes">
        <article><span>01</span><h3>Bundle transactions</h3><p>Pairs of transaction hashes are repeatedly double-hashed until one Merkle root commits the header to every transaction.</p></article>
        <article><span>02</span><h3>Search the nonce</h3><p>The 32-bit nonce changes four header bytes. If its hash misses, miners also vary time or coinbase data to obtain a new Merkle root.</p></article>
        <article><span>03</span><h3>Broadcast + verify</h3><p>Nodes independently serialize the 80-byte header, double-SHA-256 it, interpret the result as an integer, and compare it with the target.</p></article>
      </div>
      {depth === "trace" && <BitcoinFullTrace />}
      <p className="educational-note">This simulation uses a simplified header and target. It does not mine real Bitcoin or use your device for background mining.</p>
    </section>
  );
}

function CaesarLab({ depth }: { depth: Depth }) {
  const [text, setText] = useState("ATTACK AT DAWN");
  const [shift, setShift] = useState(3);
  const [focusedCharacter, setFocusedCharacter] = useState(0);
  const output = text.replace(/[a-z]/gi, (character) => {
    const base = character <= "Z" ? 65 : 97;
    return String.fromCharCode(((character.charCodeAt(0) - base + shift) % 26) + base);
  });
  const letterSteps = Array.from(text).slice(0, 18).map((character, index) => {
    if (!/[a-z]/i.test(character)) return { character, shifted: character, from: null, to: null, index };
    const from = character.toUpperCase().charCodeAt(0) - 65;
    const to = (from + shift) % 26;
    return { character, shifted: String.fromCharCode(65 + to), from, to, index };
  });
  const focus = letterSteps[focusedCharacter] || letterSteps[0];
  return (
    <section className="lab-panel">
      <SectionHeader
        eyebrow="FOUNDATIONS / SUBSTITUTION"
        title="Start with Caesar."
        description="Shift every letter by a fixed amount. It introduces keys and reversible transformation—while showing why modern cryptography needs far stronger mathematics."
        badge="BROKEN BY FREQUENCY"
      />
      <div className="caesar-wheel">
        <div className="alphabet-row"><span>PLAIN</span><code>ABCDEFGHIJKLMNOPQRSTUVWXYZ</code></div>
        <div className="shift-arrow">SHIFT +{shift} ↓</div>
        <div className="alphabet-row encrypted"><span>CIPHER</span><code>{"ABCDEFGHIJKLMNOPQRSTUVWXYZ".slice(shift)}{"ABCDEFGHIJKLMNOPQRSTUVWXYZ".slice(0, shift)}</code></div>
      </div>
      <div className="input-row">
        <label><span>MESSAGE</span><input value={text} onChange={(e) => { setText(e.target.value); setFocusedCharacter(0); }} /></label>
        <label className="shift-control"><span>SHIFT / {shift}</span><input type="range" min="1" max="25" value={shift} onChange={(e) => setShift(Number(e.target.value))} /></label>
      </div>
      {depth !== "concept" && <div className="character-shifts">
        <span className="card-label">CLICK A CHARACTER TO INSPECT ITS SHIFT</span>
        <div>
          {letterSteps.map((item, index) => (
            <button className={focusedCharacter === index ? "active" : ""} key={`${item.character}-${index}`} onClick={() => setFocusedCharacter(index)}>
              <small>{item.character === " " ? "␠" : item.character}</small>
              <b>↓</b>
              <strong>{item.shifted === " " ? "␠" : item.shifted}</strong>
            </button>
          ))}
        </div>
      </div>}
      {depth !== "concept" && focus && focus.from !== null && (
        <DeepDive
          step={`CHARACTER ${focus.index + 1}`}
          title={`${focus.character.toUpperCase()} becomes ${focus.shifted}`}
          explanation="Letters are numbered 0–25. Add the key, then take the remainder after division by 26 so Z wraps around to A. Spaces and punctuation pass through unchanged."
          formula={`(${focus.from} + ${shift}) mod 26 = ${focus.to}`}
          input={`${focus.character.toUpperCase()} = ${focus.from}`}
          output={`${focus.shifted} = ${focus.to}`}
        />
      )}
      <div className="classic-output"><span>CIPHERTEXT</span><strong>{output}</strong></div>
    </section>
  );
}

export function CryptoPlayground() {
  const [activeLab, setActiveLab] = useState<LabId>("sha256");
  const [menuOpen, setMenuOpen] = useState(false);
  const [depth, setDepth] = useState<Depth>("mechanics");
  const active = labs.find((lab) => lab.id === activeLab)!;

  const renderLab = () => {
    switch (activeLab) {
      case "sha256": return <ShaLab depth={depth} />;
      case "aes": return <AesLab depth={depth} />;
      case "chacha": return <ChaChaLab depth={depth} />;
      case "dh": return <DiffieHellmanLab depth={depth} />;
      case "rsa": return <RsaLab depth={depth} />;
      case "ecdsa": return <EcdsaLab depth={depth} />;
      case "gpg": return <GpgLab depth={depth} />;
      case "tls": return <TlsLab depth={depth} />;
      case "bitcoin": return <BitcoinLab depth={depth} />;
      case "caesar": return <CaesarLab depth={depth} />;
    }
  };

  return (
    <main className={`app-shell theme-${active.accent}`}>
      <aside className={menuOpen ? "sidebar open" : "sidebar"}>
        <div className="brand">
          <span className="brand-mark">C<span>/</span></span>
          <div><strong>CIPHERLAB</strong><small>CRYPTOGRAPHY, UNFOLDED</small></div>
        </div>
        <nav aria-label="Cryptography labs">
          <p>ALGORITHM INDEX</p>
          {labs.map((lab) => (
            <button
              key={lab.id}
              className={activeLab === lab.id ? "active" : ""}
              onClick={() => { setActiveLab(lab.id); setMenuOpen(false); window.scrollTo({ top: 0, behavior: "smooth" }); }}
            >
              <span>{lab.number}</span>
              <div><strong>{lab.label}</strong><small>{lab.family}</small></div>
              <b>↗</b>
            </button>
          ))}
        </nav>
        <div className="sidebar-footer">
          <span className="system-dot" />
          <div><strong>LAB SYSTEM ONLINE</strong><small>RUNS LOCALLY IN YOUR BROWSER</small></div>
        </div>
      </aside>
      <div className="content-shell">
        <div className="mobile-bar">
          <div className="brand"><span className="brand-mark">C<span>/</span></span><strong>CIPHERLAB</strong></div>
          <button onClick={() => setMenuOpen((value) => !value)} aria-label="Toggle algorithm menu">INDEX {menuOpen ? "×" : "＋"}</button>
        </div>
        <div className="topbar">
          <span>LAB / {active.family.toUpperCase()} / {active.label.toUpperCase()}</span>
          <div><span className="topbar-dot" /> {depth.toUpperCase()} MODE</div>
        </div>
        <DepthSwitch depth={depth} onChange={setDepth} />
        {renderLab()}
        <footer className="site-footer">
          <span>CIPHERLAB // 2026</span>
          <p>Learn the mechanism. Respect the math. Never roll your own crypto.</p>
          <span>EDUCATIONAL BUILD 0.1</span>
        </footer>
      </div>
    </main>
  );
}
