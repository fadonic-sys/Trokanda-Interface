const EU_VAT_FORMATS: Record<string, RegExp> = {
  AT: /^ATU\d{8}$/,
  BE: /^BE0?\d{9,10}$/,
  BG: /^BG\d{9,10}$/,
  CY: /^CY\d{8}[A-Z]$/,
  CZ: /^CZ\d{8,10}$/,
  DE: /^DE\d{9}$/,
  DK: /^DK\d{8}$/,
  EE: /^EE\d{9}$/,
  EL: /^EL\d{9}$/,
  ES: /^ES[A-Z0-9]\d{7}[A-Z0-9]$/,
  FI: /^FI\d{8}$/,
  FR: /^FR[A-Z0-9]{2}\d{9}$/,
  HR: /^HR\d{11}$/,
  HU: /^HU\d{8}$/,
  IE: /^IE\d{7}[A-Z]{1,2}$|^IE\d[A-Z+*]\d{5}[A-Z]$/,
  IT: /^IT\d{11}$/,
  LT: /^LT(\d{9}|\d{12})$/,
  LU: /^LU\d{8}$/,
  LV: /^LV\d{11}$/,
  MT: /^MT\d{8}$/,
  NL: /^NL\d{9}B\d{2}$/,
  PL: /^PL\d{10}$/,
  PT: /^PT\d{9}$/,
  RO: /^RO\d{2,10}$/,
  SE: /^SE\d{10}01$/,
  SI: /^SI\d{8}$/,
  SK: /^SK\d{10}$/,
};

const EU_VAT_RATES: Record<string, number> = {
  AT: 20, BE: 21, BG: 20, CY: 19, CZ: 21, DE: 19, DK: 25,
  EE: 22, EL: 24, ES: 21, FI: 24, FR: 20, HR: 25, HU: 27,
  IE: 23, IT: 22, LT: 21, LU: 17, LV: 21, MT: 18, NL: 21,
  PL: 23, PT: 23, RO: 19, SE: 25, SI: 22, SK: 20,
};

export function extractCountryCode(vatNumber: string): string | null {
  const clean = vatNumber.replace(/\s/g, "").toUpperCase();
  const match = clean.match(/^([A-Z]{2})/);
  return match ? match[1] : null;
}

export function validateVatFormat(vatNumber: string): { valid: boolean; country?: string; error?: string } {
  const clean = vatNumber.replace(/[\s.-]/g, "").toUpperCase();
  
  if (clean.length < 4) {
    return { valid: false, error: "Numéro de TVA trop court" };
  }
  
  const countryCode = extractCountryCode(clean);
  if (!countryCode) {
    return { valid: false, error: "Code pays invalide" };
  }
  
  const pattern = EU_VAT_FORMATS[countryCode];
  if (!pattern) {
    return { valid: false, error: `Pays non supporté: ${countryCode}` };
  }
  
  if (!pattern.test(clean)) {
    return { valid: false, country: countryCode, error: `Format invalide pour ${countryCode}` };
  }
  
  return { valid: true, country: countryCode };
}

export interface ViesValidationResult {
  valid: boolean;
  countryCode?: string;
  vatNumber?: string;
  name?: string;
  address?: string;
  error?: string;
}

export async function verifyVatWithVies(vatNumber: string): Promise<ViesValidationResult> {
  const clean = vatNumber.replace(/[\s.-]/g, "").toUpperCase();
  const countryCode = extractCountryCode(clean);
  
  if (!countryCode) {
    return { valid: false, error: "Code pays invalide" };
  }
  
  const vatWithoutCountry = clean.substring(2);
  
  try {
    const soapBody = `<?xml version="1.0" encoding="UTF-8"?>
<soapenv:Envelope xmlns:soapenv="http://schemas.xmlsoap.org/soap/envelope/" xmlns:urn="urn:ec.europa.eu:taxud:vies:services:checkVat:types">
   <soapenv:Header/>
   <soapenv:Body>
      <urn:checkVat>
         <urn:countryCode>${countryCode}</urn:countryCode>
         <urn:vatNumber>${vatWithoutCountry}</urn:vatNumber>
      </urn:checkVat>
   </soapenv:Body>
</soapenv:Envelope>`;

    const response = await fetch("https://ec.europa.eu/taxation_customs/vies/services/checkVatService", {
      method: "POST",
      headers: {
        "Content-Type": "text/xml;charset=UTF-8",
        "SOAPAction": "",
      },
      body: soapBody,
    });

    if (!response.ok) {
      console.error("VIES API error:", response.status);
      return { valid: false, error: "Service VIES indisponible" };
    }

    const xml = await response.text();
    
    const validMatch = xml.match(/<valid>(\w+)<\/valid>/);
    const nameMatch = xml.match(/<name>([^<]*)<\/name>/);
    const addressMatch = xml.match(/<address>([^<]*)<\/address>/);
    
    const isValid = !!(validMatch && validMatch[1].toLowerCase() === "true");
    
    return {
      valid: isValid,
      countryCode,
      vatNumber: vatWithoutCountry,
      name: nameMatch ? nameMatch[1].trim() : undefined,
      address: addressMatch ? addressMatch[1].trim() : undefined,
      error: isValid ? undefined : "Numéro de TVA non valide dans VIES",
    };
  } catch (error) {
    console.error("VIES verification error:", error);
    return { valid: false, error: "Erreur lors de la vérification VIES" };
  }
}

export function getVatRate(countryCode: string): number {
  return EU_VAT_RATES[countryCode.toUpperCase()] || 20;
}

export function calculateVatAmount(amount: number, countryCode: string): number {
  const rate = getVatRate(countryCode);
  return Math.round((amount * rate / 100) * 100) / 100;
}

export function calculatePriceWithVat(priceExclVat: number, countryCode: string): number {
  const vatAmount = calculateVatAmount(priceExclVat, countryCode);
  return Math.round((priceExclVat + vatAmount) * 100) / 100;
}

export function calculatePriceExclVat(priceInclVat: number, countryCode: string): number {
  const rate = getVatRate(countryCode);
  return Math.round((priceInclVat / (1 + rate / 100)) * 100) / 100;
}

export function isB2BTransaction(buyerVatNumber?: string, sellerVatNumber?: string): boolean {
  return !!buyerVatNumber && !!sellerVatNumber;
}

export function shouldApplyReverseCharge(
  sellerCountry: string,
  buyerCountry: string,
  buyerVatNumber?: string
): boolean {
  if (!buyerVatNumber) return false;
  return sellerCountry.toUpperCase() !== buyerCountry.toUpperCase();
}
