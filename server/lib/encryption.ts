import crypto from "crypto";

const ALGORITHM = "aes-256-gcm";
const IV_LENGTH = 12;
const AUTH_TAG_LENGTH = 16;
const SALT_LENGTH = 16;

let cachedKey: Buffer | null = null;

function getEncryptionKey(): Buffer {
  if (cachedKey) {
    return cachedKey;
  }
  
  const key = process.env.ENCRYPTION_KEY;
  if (!key) {
    throw new Error(
      "ENCRYPTION_KEY environment variable is required for bank details encryption. " +
      "Generate a 64 hex character key with: node -e \"console.log(require('crypto').randomBytes(32).toString('hex'))\""
    );
  }
  if (key.length !== 64) {
    throw new Error("ENCRYPTION_KEY must be 64 hex characters (32 bytes)");
  }
  cachedKey = Buffer.from(key, "hex");
  return cachedKey;
}

export function encrypt(plaintext: string): string {
  const key = getEncryptionKey();
  const iv = crypto.randomBytes(IV_LENGTH);
  const cipher = crypto.createCipheriv(ALGORITHM, key, iv);
  
  let encrypted = cipher.update(plaintext, "utf8", "hex");
  encrypted += cipher.final("hex");
  
  const authTag = cipher.getAuthTag();
  
  return `${iv.toString("hex")}:${authTag.toString("hex")}:${encrypted}`;
}

export function decrypt(ciphertext: string): string {
  const key = getEncryptionKey();
  const parts = ciphertext.split(":");
  
  if (parts.length !== 3) {
    throw new Error("Invalid ciphertext format");
  }
  
  const iv = Buffer.from(parts[0], "hex");
  const authTag = Buffer.from(parts[1], "hex");
  const encrypted = parts[2];
  
  const decipher = crypto.createDecipheriv(ALGORITHM, key, iv, { authTagLength: AUTH_TAG_LENGTH });
  decipher.setAuthTag(authTag);
  
  let decrypted = decipher.update(encrypted, "hex", "utf8");
  decrypted += decipher.final("utf8");
  
  return decrypted;
}

export interface BankDetailsData {
  iban: string;
  bic?: string;
  accountHolder: string;
  bankCountry: string;
}

export function encryptBankDetails(details: BankDetailsData): string {
  return encrypt(JSON.stringify(details));
}

export function decryptBankDetails(encrypted: string): BankDetailsData {
  const decrypted = decrypt(encrypted);
  return JSON.parse(decrypted) as BankDetailsData;
}

export function maskIban(iban: string): string {
  if (!iban || iban.length < 8) return "****";
  const clean = iban.replace(/\s/g, "").toUpperCase();
  return `${clean.slice(0, 4)}****${clean.slice(-4)}`;
}

export function validateIbanFormat(iban: string): boolean {
  const clean = iban.replace(/\s/g, "").toUpperCase();
  
  if (clean.length < 15 || clean.length > 34) {
    return false;
  }
  
  if (!/^[A-Z]{2}[0-9]{2}[A-Z0-9]+$/.test(clean)) {
    return false;
  }
  
  const countryLengths: Record<string, number> = {
    FR: 27, DE: 22, BE: 16, ES: 24, IT: 27, NL: 18,
    AT: 20, PT: 25, LU: 20, IE: 22, FI: 18, GR: 27,
    CH: 21, GB: 22, PL: 28, CZ: 24, SK: 24, HU: 28,
    RO: 24, BG: 22, HR: 21, SI: 19, LT: 20, LV: 21,
    EE: 20, MT: 31, CY: 28, DK: 18, SE: 24, NO: 15,
  };
  
  const countryCode = clean.slice(0, 2);
  const expectedLength = countryLengths[countryCode];
  
  if (expectedLength && clean.length !== expectedLength) {
    return false;
  }
  
  const rearranged = clean.slice(4) + clean.slice(0, 4);
  const numericIban = rearranged.replace(/[A-Z]/g, (char) => 
    (char.charCodeAt(0) - 55).toString()
  );
  
  let remainder = "";
  for (const char of numericIban) {
    remainder = (parseInt(remainder + char, 10) % 97).toString();
  }
  
  return parseInt(remainder, 10) === 1;
}

export function validateBicFormat(bic: string): boolean {
  if (!bic) return true;
  const clean = bic.replace(/\s/g, "").toUpperCase();
  return /^[A-Z]{6}[A-Z0-9]{2}([A-Z0-9]{3})?$/.test(clean);
}
