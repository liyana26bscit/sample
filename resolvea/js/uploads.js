/* ==========================================================================
   RESOLVEA — Secure Supporting Document Upload Vault (Web Crypto + IndexedDB)
   - Strict extension allowlist & dangerous/double-extension blocking
   - Binary magic-byte signature verification (prevents spoofed executables)
   - Filename sanitization (path traversal & control chars stripped)
   - Secret / private-key heuristic scan for text-based uploads
   - AES-256-GCM encryption at rest with unique 96-bit IV per file
   - SHA-256 integrity checksum verified on every download/decrypt
   NOTE: Client-side vault for static demo. Production apps should also enforce
   server-side antivirus scanning, signed object storage URLs, and KMS keys.
   ========================================================================== */
window.RSVUploads = (function () {
  const DB_NAME = 'resolvea_secure_vault_v1';
  const DB_VERSION = 1;
  const FILE_STORE = 'files';
  const KEY_STORE = 'keys';
  const MASTER_KEY_ID = 'vault_aes256_key';

  const MAX_FILES_PER_CASE = 5;
  const MAX_FILE_BYTES = 10 * 1024 * 1024; // 10 MB
  const MAX_VAULT_BYTES = 25 * 1024 * 1024; // 25 MB total

  const ALLOWED_EXTENSIONS = new Set([
    'pdf', 'png', 'jpg', 'jpeg', 'webp',
    'txt', 'csv', 'json', 'xml', 'log',
    'xlsx', 'doc', 'docx', 'zip'
  ]);

  const DANGEROUS_EXTENSIONS = new Set([
    'exe', 'dll', 'bat', 'cmd', 'ps1', 'sh', 'vbs', 'js', 'mjs', 'cjs',
    'html', 'htm', 'svg', 'php', 'py', 'rb', 'jar', 'msi', 'scr', 'com',
    'hta', 'reg', 'pif', 'lnk', 'apk', 'dmg', 'iso'
  ]);

  const TEXT_EXTENSIONS = new Set(['txt', 'csv', 'json', 'xml', 'log']);

  const SECRET_PATTERNS = [
    { label: 'Private Key block', re: /-----BEGIN [A-Z0-9 ]*PRIVATE KEY-----/i },
    { label: 'AWS Access Key', re: /\bAKIA[0-9A-Z]{16}\b/ },
    { label: 'GitHub Token', re: /\bgh[pousr]_[A-Za-z0-9]{20,}\b/ },
    { label: 'Bearer / API Secret', re: /\b(sk_live|sk_test|xox[baprs])_[A-Za-z0-9_-]{12,}\b/ }
  ];

  // Fallback in-memory stores for restricted/private contexts without IndexedDB
  const memFiles = new Map();
  let memKey = null;
  let dbPromise = null;

  function ensureCrypto() {
    if (!window.crypto || !window.crypto.subtle || !window.crypto.getRandomValues) {
      throw new Error('Secure Web Crypto API is unavailable in this browser.');
    }
  }

  function bytesToHex(bytes) {
    return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
  }

  function formatSize(bytes) {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  }

  function sanitizeFilename(rawName) {
    let base = String(rawName || 'document')
      .replace(/\\/g, '/')
      .split('/')
      .pop()
      .replace(/[\u0000-\u001F\u007F]/g, '')
      .replace(/\s+/g, ' ')
      .trim();

    base = base.replace(/^\.+/, '');
    if (!base) base = 'document';

    // Replace characters unsafe for filesystems/headers
    const dotIdx = base.lastIndexOf('.');
    const stem = (dotIdx > 0 ? base.slice(0, dotIdx) : base)
      .replace(/[^A-Za-z0-9._ -]/g, '_')
      .slice(0, 72)
      .trim() || 'document';
    const ext = dotIdx > 0 ? base.slice(dotIdx + 1).toLowerCase().replace(/[^a-z0-9]/g, '') : '';
    return ext ? `${stem}.${ext}` : stem;
  }

  function hasDangerousExtension(rawName) {
    const clean = String(rawName || '').replace(/\\/g, '/').split('/').pop().toLowerCase();
    const parts = clean.split('.').filter(Boolean);
    if (parts.length < 2) return null;
    // Inspect all trailing extensions to block double-extension tricks like file.pdf.exe
    for (let i = 1; i < parts.length; i++) {
      if (DANGEROUS_EXTENSIONS.has(parts[i])) {
        return parts[i];
      }
    }
    return null;
  }

  function verifyMagicBytes(bytes, ext) {
    if (!bytes || bytes.length === 0) return { ok: false, reason: 'Empty file (0 bytes) cannot be uploaded.' };
    const b = bytes;
    const startsWith = (...sig) => sig.every((v, i) => b.length > i && b[i] === v);

    if (ext === 'pdf') {
      return startsWith(0x25, 0x50, 0x44, 0x46)
        ? { ok: true, verified: true }
        : { ok: false, reason: 'File content does not match a valid PDF signature (%PDF).' };
    }
    if (ext === 'png') {
      return startsWith(0x89, 0x50, 0x4E, 0x47)
        ? { ok: true, verified: true }
        : { ok: false, reason: 'File content does not match a valid PNG header.' };
    }
    if (ext === 'jpg' || ext === 'jpeg') {
      return startsWith(0xFF, 0xD8, 0xFF)
        ? { ok: true, verified: true }
        : { ok: false, reason: 'File content does not match a valid JPEG header.' };
    }
    if (ext === 'webp') {
      const riff = startsWith(0x52, 0x49, 0x46, 0x46);
      const webp = b.length >= 12 && b[8] === 0x57 && b[9] === 0x45 && b[10] === 0x42 && b[11] === 0x50;
      return (riff && webp)
        ? { ok: true, verified: true }
        : { ok: false, reason: 'File content does not match a valid WEBP header.' };
    }
    if (ext === 'zip' || ext === 'docx' || ext === 'xlsx') {
      return startsWith(0x50, 0x4B)
        ? { ok: true, verified: true }
        : { ok: false, reason: `File content does not match a valid .${ext.toUpperCase()} archive header.` };
    }
    if (ext === 'doc') {
      return startsWith(0xD0, 0xCF, 0x11, 0xE0)
        ? { ok: true, verified: true }
        : { ok: false, reason: 'File content does not match a valid legacy .DOC header.' };
    }
    // Block MZ (Windows EXE/DLL) or ELF (Linux binary) disguised as text/data files
    if (startsWith(0x4D, 0x5A) || startsWith(0x7F, 0x45, 0x4C, 0x46)) {
      return { ok: false, reason: 'Executable binary signature detected and blocked.' };
    }
    return { ok: true, verified: true };
  }

  function scanTextForSecrets(bytes, ext) {
    if (!TEXT_EXTENSIONS.has(ext)) return { clean: true, hit: null };
    try {
      const sample = new TextDecoder('utf-8', { fatal: false }).decode(bytes.slice(0, 262144));
      for (const pat of SECRET_PATTERNS) {
        if (pat.re.test(sample)) {
          return { clean: false, hit: pat.label };
        }
      }
    } catch {
      /* ignore decode failures */
    }
    return { clean: true, hit: null };
  }

  async function sha256Hex(buffer) {
    ensureCrypto();
    const digest = await window.crypto.subtle.digest('SHA-256', buffer);
    return bytesToHex(new Uint8Array(digest));
  }

  function openDb() {
    if (typeof indexedDB === 'undefined') return Promise.resolve(null);
    if (dbPromise) return dbPromise;
    dbPromise = new Promise((resolve) => {
      try {
        const req = indexedDB.open(DB_NAME, DB_VERSION);
        req.onupgradeneeded = () => {
          const db = req.result;
          if (!db.objectStoreNames.contains(FILE_STORE)) db.createObjectStore(FILE_STORE, { keyPath: 'storageKey' });
          if (!db.objectStoreNames.contains(KEY_STORE)) db.createObjectStore(KEY_STORE, { keyPath: 'id' });
        };
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => resolve(null);
      } catch {
        resolve(null);
      }
    });
    return dbPromise;
  }

  async function getVaultKey() {
    ensureCrypto();
    const db = await openDb();
    if (!db) {
      if (!memKey) {
        memKey = await window.crypto.subtle.generateKey({ name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
      }
      return memKey;
    }

    const existing = await new Promise((resolve) => {
      const tx = db.transaction(KEY_STORE, 'readonly');
      const req = tx.objectStore(KEY_STORE).get(MASTER_KEY_ID);
      req.onsuccess = () => resolve(req.result ? req.result.key : null);
      req.onerror = () => resolve(null);
    });
    if (existing) return existing;

    const key = await window.crypto.subtle.generateKey({ name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
    await new Promise((resolve) => {
      const tx = db.transaction(KEY_STORE, 'readwrite');
      tx.objectStore(KEY_STORE).put({ id: MASTER_KEY_ID, key });
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    });
    return key;
  }

  async function putEncryptedRecord(record) {
    const db = await openDb();
    if (!db) {
      memFiles.set(record.storageKey, record);
      return;
    }
    await new Promise((resolve, reject) => {
      const tx = db.transaction(FILE_STORE, 'readwrite');
      tx.objectStore(FILE_STORE).put(record);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error || new Error('Failed to store encrypted document.'));
    });
  }

  async function getEncryptedRecord(storageKey) {
    const db = await openDb();
    if (!db) return memFiles.get(storageKey) || null;
    return new Promise((resolve) => {
      const tx = db.transaction(FILE_STORE, 'readonly');
      const req = tx.objectStore(FILE_STORE).get(storageKey);
      req.onsuccess = () => resolve(req.result || null);
      req.onerror = () => resolve(null);
    });
  }

  async function removeEncryptedRecord(storageKey) {
    if (!storageKey) return;
    memFiles.delete(storageKey);
    const db = await openDb();
    if (!db) return;
    await new Promise((resolve) => {
      const tx = db.transaction(FILE_STORE, 'readwrite');
      tx.objectStore(FILE_STORE).delete(storageKey);
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    });
  }

  async function getTotalVaultBytes() {
    const db = await openDb();
    if (!db) {
      let sum = 0;
      memFiles.forEach((r) => { sum += r.size || 0; });
      return sum;
    }
    return new Promise((resolve) => {
      const tx = db.transaction(FILE_STORE, 'readonly');
      const req = tx.objectStore(FILE_STORE).getAll();
      req.onsuccess = () => {
        const total = (req.result || []).reduce((acc, r) => acc + (r.size || 0), 0);
        resolve(total);
      };
      req.onerror = () => resolve(0);
    });
  }

  async function secureUpload(file, existingCount, uploadedBy) {
    if (!file) return { ok: false, error: 'No file selected.' };
    if (existingCount >= MAX_FILES_PER_CASE) {
      return { ok: false, error: `Maximum ${MAX_FILES_PER_CASE} supporting documents allowed.` };
    }

    const dangerousExt = hasDangerousExtension(file.name);
    if (dangerousExt) {
      return { ok: false, error: `Blocked "${file.name}": .${dangerousExt.toUpperCase()} files are prohibited for security.` };
    }

    const safeName = sanitizeFilename(file.name);
    const ext = safeName.includes('.') ? safeName.split('.').pop().toLowerCase() : '';
    if (!ALLOWED_EXTENSIONS.has(ext)) {
      return { ok: false, error: `Unsupported file type ".${ext || 'unknown'}". Allowed: PDF, PNG, JPG, WEBP, TXT, CSV, JSON, XML, LOG, XLSX, DOC, DOCX, ZIP.` };
    }

    if (file.size === 0) {
      return { ok: false, error: `"${safeName}" is empty (0 bytes).` };
    }
    if (file.size > MAX_FILE_BYTES) {
      return { ok: false, error: `"${safeName}" exceeds the 10 MB per-file limit.` };
    }

    const currentUsed = await getTotalVaultBytes();
    if (currentUsed + file.size > MAX_VAULT_BYTES) {
      return { ok: false, error: 'Local secure vault quota (25 MB) reached. Remove old attachments first.' };
    }

    const buffer = await file.arrayBuffer();
    const bytes = new Uint8Array(buffer);

    const sigCheck = verifyMagicBytes(bytes, ext);
    if (!sigCheck.ok) {
      return { ok: false, error: `Blocked "${safeName}": ${sigCheck.reason}` };
    }

    const secretCheck = scanTextForSecrets(bytes, ext);
    if (!secretCheck.clean) {
      return { ok: false, error: `Blocked "${safeName}": detected possible ${secretCheck.hit}. Please redact secrets before uploading.` };
    }

    ensureCrypto();
    const sha256 = await sha256Hex(buffer);
    const key = await getVaultKey();
    const iv = window.crypto.getRandomValues(new Uint8Array(12));
    const ciphertext = await window.crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, buffer);

    const randomIdBytes = window.crypto.getRandomValues(new Uint8Array(12));
    const storageKey = `doc-${bytesToHex(randomIdBytes)}`;
    const mime = file.type || 'application/octet-stream';

    await putEncryptedRecord({
      storageKey,
      name: safeName,
      mime,
      size: file.size,
      iv: Array.from(iv),
      ciphertext,
      sha256,
      uploadedAt: new Date().toISOString()
    });

    return {
      ok: true,
      meta: {
        id: storageKey,
        storageKey,
        name: safeName,
        size: file.size,
        sizeLabel: formatSize(file.size),
        type: ext.toUpperCase(),
        mime,
        sha256,
        shortHash: `${sha256.slice(0, 12)}…`,
        encrypted: true,
        algorithm: 'AES-256-GCM',
        signatureVerified: sigCheck.verified,
        scanStatus: 'clean',
        uploadedAt: new Date().toISOString(),
        uploadedBy: uploadedBy || 'Current User'
      }
    };
  }

  async function verifyAndDecrypt(meta) {
    if (!meta || !meta.storageKey) {
      return { ok: false, error: 'Legacy attachment (metadata only — no encrypted blob stored).' };
    }
    const rec = await getEncryptedRecord(meta.storageKey);
    if (!rec) {
      return { ok: false, error: 'Encrypted file not found in this browser’s secure vault.' };
    }
    ensureCrypto();
    const key = await getVaultKey();
    const iv = new Uint8Array(rec.iv);
    const plaintext = await window.crypto.subtle.decrypt({ name: 'AES-GCM', iv }, key, rec.ciphertext);
    const actualHash = await sha256Hex(plaintext);
    const expectedHash = meta.sha256 || rec.sha256;
    if (actualHash !== expectedHash) {
      return { ok: false, tampered: true, error: 'Integrity check failed: SHA-256 mismatch detected!' };
    }
    return { ok: true, buffer: plaintext, mime: rec.mime || meta.mime || 'application/octet-stream', name: sanitizeFilename(meta.name || rec.name), sha256: actualHash };
  }

  return {
    MAX_FILES_PER_CASE,
    MAX_FILE_BYTES,
    sanitizeFilename,
    hasDangerousExtension,
    verifyMagicBytes,
    scanTextForSecrets,
    secureUpload,
    verifyAndDecrypt,
    removeEncryptedRecord,
    getTotalVaultBytes,
    formatSize
  };
})();
