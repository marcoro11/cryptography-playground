import type { Metadata } from "next";
import { CryptoPlayground } from "./CryptoPlayground";

export const metadata: Metadata = {
  title: "Cipherlab — Cryptography, unfolded",
  description:
    "An interactive cryptography playground for hashes, encryption, signatures, key exchange, GPG, and Bitcoin mining.",
};

export default function Home() {
  return <CryptoPlayground />;
}
