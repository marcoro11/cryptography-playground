"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";

type LabId = "sha256" | "aes" | "dh" | "rsa" | "gpg" | "bitcoin" | "caesar";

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
  { id: "dh", number: "03", label: "Diffie–Hellman", family: "Key exchange", accent: "violet" },
  { id: "rsa", number: "04", label: "RSA / ECDSA", family: "Signatures", accent: "pink" },
  { id: "gpg", number: "05", label: "GPG", family: "Workflow", accent: "orange" },
  { id: "bitcoin", number: "06", label: "Bitcoin", family: "Proof of work", accent: "bitcoin" },
  { id: "caesar", number: "07", label: "Classic ciphers", family: "Foundations", accent: "blue" },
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

function bytesToHex(buffer: ArrayBuffer) {
  return Array.from(new Uint8Array(buffer))
    .map((byte) => byte.toString(16).padStart(2, "0"))
    .join("");
}

async function digest(value: string) {
  const bytes = new TextEncoder().encode(value);
  return bytesToHex(await crypto.subtle.digest("SHA-256", bytes));
}

async function doubleDigest(value: string) {
  const bytes = new TextEncoder().encode(value);
  const firstPass = await crypto.subtle.digest("SHA-256", bytes);
  return bytesToHex(await crypto.subtle.digest("SHA-256", firstPass));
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
        STEP {String(active + 1).padStart(2, "0")} / {String(total).padStart(2, "0")}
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
    }, 740);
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

function ShaLab() {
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

  return (
    <section className="lab-panel">
      <SectionHeader
        eyebrow="HASH FUNCTION / FIPS 180-4"
        title="SHA-256, unfolded."
        description="Watch a message become a fixed 256-bit fingerprint. Hashing is deterministic and one-way—it is not encryption."
        badge="NO SECRET KEY"
      />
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
    </section>
  );
}

function AesLab() {
  const animation = useAnimation(aesStages.length);
  const [message, setMessage] = useState("meet at 22:00");
  const matrix = useMemo(() => {
    const seed = Array.from(new TextEncoder().encode(message.padEnd(16, " "))).slice(0, 16);
    return seed.map((value, index) => (value ^ ((animation.active + 1) * 37 + index * 13)) & 255);
  }, [message, animation.active]);

  return (
    <section className="lab-panel">
      <SectionHeader
        eyebrow="SYMMETRIC CIPHER / AES-256"
        title="One key. Fourteen rounds."
        description="AES repeatedly substitutes, shifts, mixes, and combines data with round keys. The same secret unlocks what it locks."
        badge="SHARED SECRET"
      />
      <div className="input-row">
        <label>
          <span>PLAINTEXT</span>
          <input value={message} maxLength={32} onChange={(event) => setMessage(event.target.value)} />
        </label>
        <div className="metric"><span>KEY SIZE</span><strong>256 bits</strong></div>
        <div className="metric"><span>ROUNDS</span><strong>14</strong></div>
      </div>
      <Pipeline stages={aesStages} active={animation.active} accent="cyan" />
      <div className="cipher-stage">
        <div>
          <span className="card-label">STATE MATRIX / ROUND {animation.active * 3}</span>
          <div className="byte-matrix">
            {matrix.map((value, index) => <code key={index}>{value.toString(16).padStart(2, "0")}</code>)}
          </div>
        </div>
        <div className="round-log">
          <span className="card-label">TRANSFORMATION LOG</span>
          <p className={animation.active >= 1 ? "done" : ""}>01 · derive independent round keys</p>
          <p className={animation.active >= 2 ? "done" : ""}>02 · replace bytes through nonlinear S-box</p>
          <p className={animation.active >= 3 ? "done" : ""}>03 · rotate rows to spread influence</p>
          <p className={animation.active >= 4 ? "done" : ""}>04 · mix columns in GF(2⁸)</p>
        </div>
      </div>
      <Controls {...animation} total={aesStages.length} onToggle={animation.toggle} onStep={animation.step} onReset={animation.reset} />
    </section>
  );
}

function DiffieHellmanLab() {
  const [alice, setAlice] = useState(6);
  const [bob, setBob] = useState(15);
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

  return (
    <section className="lab-panel">
      <SectionHeader
        eyebrow="KEY AGREEMENT / TOY NUMBERS"
        title="Agree without revealing."
        description="Alice and Bob derive the same secret across a public channel. The tiny numbers below make the math visible; real systems use enormous groups or elliptic curves."
        badge="PUBLIC CHANNEL"
      />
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
    </section>
  );
}

function RsaLab() {
  const animation = useAnimation(signaturesStages.length);
  const [tampered, setTampered] = useState(false);
  return (
    <section className="lab-panel">
      <SectionHeader
        eyebrow="DIGITAL SIGNATURES / RSA + ECDSA"
        title="Prove who signed it."
        description="A signature binds a private key to a message digest. Anyone with the public key can verify authenticity and integrity."
        badge={tampered ? "VERIFICATION FAILED" : "SIGNATURE VALID"}
      />
      <Pipeline stages={signaturesStages} active={animation.active} accent="pink" />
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
    </section>
  );
}

function GpgLab() {
  const animation = useAnimation(gpgStages.length);
  const [mode, setMode] = useState<"encrypt" | "decrypt">("encrypt");
  const stages = mode === "encrypt" ? gpgStages : [...gpgStages].reverse();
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
      <div className="gpg-packet">
        <div><span>PKESK</span><strong>Encrypted session key</strong><code>packet tag 1 · RSA / ECDH</code></div>
        <div><span>SEIPD</span><strong>Encrypted message body</strong><code>packet tag 18 · AES-256</code></div>
        <div><span>MDC</span><strong>Integrity protection</strong><code>tamper detection</code></div>
      </div>
      <Controls {...animation} total={stages.length} onToggle={animation.toggle} onStep={animation.step} onReset={animation.reset} />
    </section>
  );
}

function BitcoinLab() {
  const [difficulty, setDifficulty] = useState(2);
  const [nonce, setNonce] = useState(0);
  const [attempts, setAttempts] = useState(0);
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
        const hash = await doubleDigest(`${header}|nonce:${candidate}`);
        attemptsRef.current += 1;
        if (attemptsRef.current % 6 === 0) {
          setNonce(candidate);
          setAttempts(attemptsRef.current);
          setCurrentHash(hash);
        }
        if (hash.startsWith(target)) {
          setNonce(candidate);
          setAttempts(attemptsRef.current);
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
            <div><dt>MERKLE ROOT</dt><dd>e3b0c4…b855</dd></div>
            <div><dt>TIMESTAMP</dt><dd>1722463200</dd></div>
            <div><dt>NONCE</dt><dd className="nonce">{nonce.toLocaleString()}</dd></div>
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
            <span>DEMO TARGET</span>
            <code>{"0".repeat(difficulty)}{"f".repeat(12 - difficulty)}…</code>
            <i style={{ width: `${Math.max(10, 100 - difficulty * 18)}%` }} />
          </div>
          <label className="difficulty">
            <span>DIFFICULTY <strong>{difficulty}</strong></span>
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
        <article><span>01</span><h3>Bundle transactions</h3><p>Transaction hashes combine into a Merkle root, committing the block to its contents.</p></article>
        <article><span>02</span><h3>Search the nonce</h3><p>Every nonce produces an unpredictable double SHA-256 hash. There is no useful shortcut.</p></article>
        <article><span>03</span><h3>Broadcast + verify</h3><p>Nodes hash the header once and instantly confirm that it satisfies the target.</p></article>
      </div>
      <p className="educational-note">This simulation uses a simplified header and target. It does not mine real Bitcoin or use your device for background mining.</p>
    </section>
  );
}

function CaesarLab() {
  const [text, setText] = useState("ATTACK AT DAWN");
  const [shift, setShift] = useState(3);
  const output = text.replace(/[a-z]/gi, (character) => {
    const base = character <= "Z" ? 65 : 97;
    return String.fromCharCode(((character.charCodeAt(0) - base + shift) % 26) + base);
  });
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
        <label><span>MESSAGE</span><input value={text} onChange={(e) => setText(e.target.value)} /></label>
        <label className="shift-control"><span>SHIFT / {shift}</span><input type="range" min="1" max="25" value={shift} onChange={(e) => setShift(Number(e.target.value))} /></label>
      </div>
      <div className="classic-output"><span>CIPHERTEXT</span><strong>{output}</strong></div>
    </section>
  );
}

export function CryptoPlayground() {
  const [activeLab, setActiveLab] = useState<LabId>("sha256");
  const [menuOpen, setMenuOpen] = useState(false);
  const active = labs.find((lab) => lab.id === activeLab)!;

  const renderLab = () => {
    switch (activeLab) {
      case "sha256": return <ShaLab />;
      case "aes": return <AesLab />;
      case "dh": return <DiffieHellmanLab />;
      case "rsa": return <RsaLab />;
      case "gpg": return <GpgLab />;
      case "bitcoin": return <BitcoinLab />;
      case "caesar": return <CaesarLab />;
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
          <div><span className="topbar-dot" /> INTERACTIVE MODE</div>
        </div>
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
