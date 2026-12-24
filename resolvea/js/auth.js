/* ==========================================================================
   RESOLVEA — Secure Client-Side Authentication Module (Web Crypto API)
   - Salted PBKDF2-SHA256 password hashing (100,000 iterations)
   - Constant-time comparison (timingSafeEqual)
   - CSPRNG 256-bit session tokens with explicit expiry
   - Brute-force lockout (5 failed attempts -> 60s cooldown)
   - Single-use hashed 6-digit password reset codes (10 min expiry)
   NOTE: Client-side demo only. Production deployments should perform password
   verification, session cookies (HttpOnly/Secure/SameSite), and email OTP
   delivery on a backend server.
   ========================================================================== */
window.RSVAuth = (function () {
  const ACCOUNTS_KEY = 'resolvea_auth_accounts_v1';
  const SESSION_KEY = 'resolvea_auth_session_v1';
  const LOCKOUT_KEY = 'resolvea_auth_lockouts_v1';
  const RESET_KEY = 'resolvea_auth_resets_v1';

  const PBKDF2_ITERATIONS = 100000;
  const MAX_LOGIN_ATTEMPTS = 5;
  const LOCKOUT_MS = 60 * 1000;
  const RESET_TTL_MS = 10 * 60 * 1000;
  const MAX_RESET_ATTEMPTS = 5;
  const SESSION_TTL_SHORT_MS = 2 * 60 * 60 * 1000; // 2 hours
  const SESSION_TTL_LONG_MS = 7 * 24 * 60 * 60 * 1000; // 7 days

  function ensureCrypto() {
    if (!window.crypto || !window.crypto.subtle || !window.crypto.getRandomValues) {
      throw new Error('Secure Web Crypto API is unavailable in this browser context.');
    }
  }

  function bytesToHex(bytes) {
    return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
  }

  function hexToBytes(hex) {
    const clean = String(hex || '');
    const out = new Uint8Array(clean.length / 2);
    for (let i = 0; i < out.length; i++) {
      out[i] = parseInt(clean.slice(i * 2, i * 2 + 2), 16);
    }
    return out;
  }

  function timingSafeEqual(aHex, bHex) {
    if (typeof aHex !== 'string' || typeof bHex !== 'string' || aHex.length !== bHex.length) {
      return false;
    }
    let diff = 0;
    for (let i = 0; i < aHex.length; i++) {
      diff |= aHex.charCodeAt(i) ^ bHex.charCodeAt(i);
    }
    return diff === 0;
  }

  function randomHex(byteLen) {
    ensureCrypto();
    const buf = new Uint8Array(byteLen);
    window.crypto.getRandomValues(buf);
    return bytesToHex(buf);
  }

  function randomOtp6() {
    ensureCrypto();
    const buf = new Uint32Array(1);
    window.crypto.getRandomValues(buf);
    return String(100000 + (buf[0] % 900000));
  }

  async function hashSecret(secret, saltHex) {
    ensureCrypto();
    const enc = new TextEncoder();
    const keyMaterial = await window.crypto.subtle.importKey(
      'raw',
      enc.encode(secret),
      { name: 'PBKDF2' },
      false,
      ['deriveBits']
    );
    const bits = await window.crypto.subtle.deriveBits(
      {
        name: 'PBKDF2',
        salt: hexToBytes(saltHex),
        iterations: PBKDF2_ITERATIONS,
        hash: 'SHA-256'
      },
      keyMaterial,
      256
    );
    return bytesToHex(new Uint8Array(bits));
  }

  function readJson(storage, key, fallback) {
    try {
      const raw = storage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch {
      return fallback;
    }
  }

  function writeJson(storage, key, value) {
    try {
      storage.setItem(key, JSON.stringify(value));
    } catch {
      /* ignore quota errors */
    }
  }

  function getAccounts() {
    return readJson(localStorage, ACCOUNTS_KEY, []);
  }

  function saveAccounts(list) {
    writeJson(localStorage, ACCOUNTS_KEY, list);
  }

  function normalizeEmail(email) {
    return String(email || '').trim().toLowerCase();
  }

  function publicProfile(account) {
    if (!account) return null;
    return {
      id: account.id,
      name: account.name,
      email: account.email,
      mobile: account.mobile || '',
      address: account.address || '',
      role: account.role || 'Member',
      createdAt: account.createdAt
    };
  }

  /* Seed one default demo account with a proper salted PBKDF2 hash */
  async function init() {
    const existing = getAccounts();
    if (existing.length > 0) return;
    try {
      const salt = randomHex(16);
      const hash = await hashSecret('Resolvea@2026', salt);
      saveAccounts([
        {
          id: 'usr-demo',
          name: 'Ananya Menon',
          email: 'ananya@resolvea.io',
          mobile: '+91 9876543210',
          address: '42 Harbor Tech Park, Kochi, Kerala 682001',
          role: 'Operations Lead',
          salt,
          hash,
          iterations: PBKDF2_ITERATIONS,
          createdAt: '2026-12-01T08:00:00Z'
        }
      ]);
    } catch {
      /* Web Crypto unavailable — fail safely without storing plaintext */
    }
  }

  function isStrongPassword(pwd) {
    const v = String(pwd || '');
    return v.length >= 8 && /[A-Z]/.test(v) && /[\d!@#$%^&*()_+\-=[\]{};':"\\|,.<>/?]/.test(v);
  }

  /* Lockout Helpers */
  function getLockouts() {
    return readJson(localStorage, LOCKOUT_KEY, {});
  }

  function getLockoutRemainingMs(email) {
    const rec = getLockouts()[normalizeEmail(email)];
    if (!rec || !rec.lockedUntil) return 0;
    const rem = rec.lockedUntil - Date.now();
    return rem > 0 ? rem : 0;
  }

  function recordFailedLogin(email) {
    const key = normalizeEmail(email);
    const map = getLockouts();
    const cur = map[key] || { count: 0, lockedUntil: 0 };
    if (cur.lockedUntil && cur.lockedUntil <= Date.now()) {
      cur.count = 0;
      cur.lockedUntil = 0;
    }
    cur.count += 1;
    if (cur.count >= MAX_LOGIN_ATTEMPTS) {
      cur.lockedUntil = Date.now() + LOCKOUT_MS;
      cur.count = 0;
    }
    map[key] = cur;
    writeJson(localStorage, LOCKOUT_KEY, map);
    return cur;
  }

  function clearLockout(email) {
    const key = normalizeEmail(email);
    const map = getLockouts();
    if (map[key]) {
      delete map[key];
      writeJson(localStorage, LOCKOUT_KEY, map);
    }
  }

  /* Session Helpers */
  function createSession(account, remember) {
    clearSession();
    const ttl = remember ? SESSION_TTL_LONG_MS : SESSION_TTL_SHORT_MS;
    const session = {
      token: randomHex(32),
      userId: account.id,
      email: account.email,
      issuedAt: Date.now(),
      expiresAt: Date.now() + ttl,
      remember: Boolean(remember)
    };
    const store = remember ? localStorage : sessionStorage;
    writeJson(store, SESSION_KEY, session);
    return session;
  }

  function getRawSession() {
    const s = readJson(sessionStorage, SESSION_KEY, null);
    if (s) return { session: s, store: sessionStorage };
    const l = readJson(localStorage, SESSION_KEY, null);
    if (l) return { session: l, store: localStorage };
    return null;
  }

  function clearSession() {
    sessionStorage.removeItem(SESSION_KEY);
    localStorage.removeItem(SESSION_KEY);
  }

  function getSessionUser() {
    const found = getRawSession();
    if (!found || !found.session) return null;
    const { session } = found;
    if (!session.token || !session.expiresAt || session.expiresAt <= Date.now()) {
      clearSession();
      return null;
    }
    const account = getAccounts().find((a) => a.id === session.userId && a.email === session.email);
    if (!account) {
      clearSession();
      return null;
    }
    return { user: publicProfile(account), session };
  }

  function isAuthenticated() {
    return Boolean(getSessionUser());
  }

  function logout() {
    const active = getSessionUser();
    clearSession();
    return active ? active.user : null;
  }

  /* Registration with Salted PBKDF2 Hash */
  async function register({ name, email, mobile, password, address }) {
    await init();
    const normEmail = normalizeEmail(email);
    const accounts = getAccounts();
    if (accounts.some((a) => a.email === normEmail)) {
      return { ok: false, field: 'email', error: 'An account with this email is already registered.' };
    }
    if (!isStrongPassword(password)) {
      return { ok: false, field: 'password', error: 'Use 8+ characters with an uppercase letter and a number or symbol.' };
    }
    const salt = randomHex(16);
    const hash = await hashSecret(password, salt);
    const account = {
      id: `usr-${randomHex(6)}`,
      name: String(name || '').trim(),
      email: normEmail,
      mobile: String(mobile || '').trim(),
      address: String(address || '').trim(),
      role: 'Registered Member',
      salt,
      hash,
      iterations: PBKDF2_ITERATIONS,
      createdAt: new Date().toISOString()
    };
    saveAccounts([account, ...accounts]);
    createSession(account, false);
    return { ok: true, user: publicProfile(account) };
  }

  /* Secure Login with Lockout & Constant-Time Verification */
  async function login({ email, password, remember }) {
    await init();
    const normEmail = normalizeEmail(email);
    const remMs = getLockoutRemainingMs(normEmail);
    if (remMs > 0) {
      const secs = Math.ceil(remMs / 1000);
      return { ok: false, lockedSeconds: secs, error: `Too many failed attempts. Please wait ${secs}s before trying again.` };
    }

    const accounts = getAccounts();
    const account = accounts.find((a) => a.email === normEmail);

    // Always perform hashing work even when email isn't found to reduce timing leaks
    const salt = account ? account.salt : '00112233445566778899aabbccddeeff';
    const expected = account ? account.hash : '0'.repeat(64);
    const computed = await hashSecret(String(password || ''), salt);
    const match = Boolean(account) && timingSafeEqual(computed, expected);

    if (!match) {
      const state = recordFailedLogin(normEmail);
      if (state.lockedUntil && state.lockedUntil > Date.now()) {
        const secs = Math.ceil((state.lockedUntil - Date.now()) / 1000);
        return { ok: false, lockedSeconds: secs, error: `Account temporarily locked after ${MAX_LOGIN_ATTEMPTS} failed attempts. Try again in ${secs}s.` };
      }
      const left = MAX_LOGIN_ATTEMPTS - state.count;
      return { ok: false, error: `Invalid email or password. (${left} attempt${left === 1 ? '' : 's'} remaining)` };
    }

    clearLockout(normEmail);
    createSession(account, remember);
    return { ok: true, user: publicProfile(account) };
  }

  /* Forgot Password Step 1: Request Single-Use Hashed Reset Code */
  async function requestPasswordReset(email) {
    await init();
    const normEmail = normalizeEmail(email);
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(normEmail)) {
      return { ok: false, error: 'Please enter a valid email address.' };
    }

    const accounts = getAccounts();
    const account = accounts.find((a) => a.email === normEmail);
    const resets = readJson(localStorage, RESET_KEY, {});

    if (account) {
      const code = randomOtp6();
      const salt = randomHex(16);
      const codeHash = await hashSecret(code, salt);
      resets[normEmail] = {
        salt,
        codeHash,
        expiresAt: Date.now() + RESET_TTL_MS,
        attempts: 0,
        used: false
      };
      writeJson(localStorage, RESET_KEY, resets);
      // Demo preview code returned strictly for local non-SMTP testing
      return {
        ok: true,
        email: normEmail,
        message: 'If an account matches that email, a 6-digit reset code has been sent.',
        demoCode: code,
        expiresInMinutes: 10
      };
    }

    // Generic message prevents account enumeration
    return {
      ok: true,
      email: normEmail,
      message: 'If an account matches that email, a 6-digit reset code has been sent.',
      demoCode: null,
      expiresInMinutes: 10
    };
  }

  /* Forgot Password Step 2: Verify Code & Rotate Password Hash */
  async function confirmPasswordReset({ email, code, newPassword }) {
    await init();
    const normEmail = normalizeEmail(email);
    const cleanCode = String(code || '').replace(/\D/g, '');
    if (cleanCode.length !== 6) {
      return { ok: false, field: 'code', error: 'Enter the 6-digit verification code.' };
    }
    if (!isStrongPassword(newPassword)) {
      return { ok: false, field: 'password', error: 'Use 8+ characters with an uppercase letter and a number or symbol.' };
    }

    const resets = readJson(localStorage, RESET_KEY, {});
    const rec = resets[normEmail];
    if (!rec || rec.used) {
      return { ok: false, field: 'code', error: 'Invalid or already used verification code. Request a new one.' };
    }
    if (rec.expiresAt <= Date.now()) {
      delete resets[normEmail];
      writeJson(localStorage, RESET_KEY, resets);
      return { ok: false, field: 'code', error: 'This verification code has expired. Please request a new code.' };
    }
    if (rec.attempts >= MAX_RESET_ATTEMPTS) {
      delete resets[normEmail];
      writeJson(localStorage, RESET_KEY, resets);
      return { ok: false, field: 'code', error: 'Too many invalid attempts. Please request a new reset code.' };
    }

    const computed = await hashSecret(cleanCode, rec.salt);
    if (!timingSafeEqual(computed, rec.codeHash)) {
      rec.attempts += 1;
      resets[normEmail] = rec;
      writeJson(localStorage, RESET_KEY, resets);
      const rem = MAX_RESET_ATTEMPTS - rec.attempts;
      return { ok: false, field: 'code', error: rem > 0 ? `Incorrect code. ${rem} attempt${rem === 1 ? '' : 's'} remaining.` : 'Too many invalid attempts. Request a new code.' };
    }

    const accounts = getAccounts();
    const idx = accounts.findIndex((a) => a.email === normEmail);
    if (idx === -1) {
      return { ok: false, field: 'code', error: 'Unable to complete reset. Please request a new code.' };
    }

    const newSalt = randomHex(16);
    const newHash = await hashSecret(newPassword, newSalt);
    accounts[idx].salt = newSalt;
    accounts[idx].hash = newHash;
    accounts[idx].iterations = PBKDF2_ITERATIONS;
    saveAccounts(accounts);

    // Mark reset token single-use, clear lockout, and revoke active sessions
    rec.used = true;
    delete resets[normEmail];
    writeJson(localStorage, RESET_KEY, resets);
    clearLockout(normEmail);
    clearSession();

    return { ok: true, email: normEmail };
  }

  return {
    init,
    register,
    login,
    logout,
    getSessionUser,
    isAuthenticated,
    requestPasswordReset,
    confirmPasswordReset,
    isStrongPassword
  };
})();
