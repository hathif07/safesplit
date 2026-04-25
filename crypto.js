const crypto = require("crypto");
const { MASTER_KEY } = require("../config");

const PRIME = 257;

function randomInt(maxExclusive) {
  return crypto.randomInt(0, maxExclusive);
}

function mod(value) {
  let result = value % PRIME;
  if (result < 0) result += PRIME;
  return result;
}

function modPow(base, exp) {
  let result = 1;
  let current = mod(base);
  let exponent = exp;

  while (exponent > 0) {
    if (exponent % 2 === 1) result = mod(result * current);
    current = mod(current * current);
    exponent = Math.floor(exponent / 2);
  }

  return result;
}

function modInverse(value) {
  if (value === 0) {
    throw new Error("Cannot invert zero in finite field");
  }
  return modPow(value, PRIME - 2);
}

function evaluatePolynomial(coefficients, x) {
  return coefficients.reduce((acc, coefficient, index) => {
    return mod(acc + coefficient * modPow(x, index));
  }, 0);
}

function splitSecret(secretBuffer, totalShares, threshold) {
  if (threshold > totalShares) {
    throw new Error("Threshold cannot be greater than total shares");
  }

  const shares = Array.from({ length: totalShares }, (_, index) => ({
    x: index + 1,
    y: [],
  }));

  for (const byte of secretBuffer) {
    const coefficients = [byte];
    for (let i = 1; i < threshold; i += 1) {
      coefficients.push(randomInt(PRIME));
    }

    for (const share of shares) {
      share.y.push(evaluatePolynomial(coefficients, share.x));
    }
  }

  return shares;
}

function reconstructSecret(shares, threshold) {
  if (shares.length < threshold) {
    throw new Error(`At least ${threshold} shares are required`);
  }

  const points = shares.slice(0, threshold);
  const secretBytes = [];
  const byteCount = points[0].y.length;

  for (let byteIndex = 0; byteIndex < byteCount; byteIndex += 1) {
    let secret = 0;

    for (let i = 0; i < points.length; i += 1) {
      const xi = points[i].x;
      const yi = points[i].y[byteIndex];
      let numerator = 1;
      let denominator = 1;

      for (let j = 0; j < points.length; j += 1) {
        if (i === j) continue;
        const xj = points[j].x;
        numerator = mod(numerator * -xj);
        denominator = mod(denominator * (xi - xj));
      }

      const lagrange = mod(numerator * modInverse(denominator));
      secret = mod(secret + yi * lagrange);
    }

    if (secret < 0 || secret > 255) {
      throw new Error("Recovered invalid byte while reconstructing secret");
    }

    secretBytes.push(secret);
  }

  return Buffer.from(secretBytes);
}

function deriveWrappingKey() {
  return crypto.createHash("sha256").update(MASTER_KEY).digest();
}

function encryptText(plaintext) {
  const dataKey = crypto.randomBytes(32);
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv("aes-256-gcm", dataKey, iv);

  const ciphertext = Buffer.concat([cipher.update(plaintext, "utf8"), cipher.final()]);
  const authTag = cipher.getAuthTag();

  const wrappingKey = deriveWrappingKey();
  const dataKeyIv = crypto.randomBytes(12);
  const dataKeyCipher = crypto.createCipheriv("aes-256-gcm", wrappingKey, dataKeyIv);
  const wrappedKey = Buffer.concat([dataKeyCipher.update(dataKey), dataKeyCipher.final()]);
  const wrappedKeyTag = dataKeyCipher.getAuthTag();

  return {
    encryptedPayload: {
      iv: iv.toString("base64"),
      authTag: authTag.toString("base64"),
      ciphertext: ciphertext.toString("base64"),
    },
    wrappedKey: {
      iv: dataKeyIv.toString("base64"),
      authTag: wrappedKeyTag.toString("base64"),
      ciphertext: wrappedKey.toString("base64"),
    },
    plainDataKey: dataKey,
  };
}

function unwrapDataKey(wrappedKey) {
  const wrappingKey = deriveWrappingKey();
  const decipher = crypto.createDecipheriv(
    "aes-256-gcm",
    wrappingKey,
    Buffer.from(wrappedKey.iv, "base64")
  );
  decipher.setAuthTag(Buffer.from(wrappedKey.authTag, "base64"));

  return Buffer.concat([
    decipher.update(Buffer.from(wrappedKey.ciphertext, "base64")),
    decipher.final(),
  ]);
}

function decryptText(encryptedPayload, dataKey) {
  const decipher = crypto.createDecipheriv(
    "aes-256-gcm",
    dataKey,
    Buffer.from(encryptedPayload.iv, "base64")
  );
  decipher.setAuthTag(Buffer.from(encryptedPayload.authTag, "base64"));

  return Buffer.concat([
    decipher.update(Buffer.from(encryptedPayload.ciphertext, "base64")),
    decipher.final(),
  ]).toString("utf8");
}

function hashShare(share) {
  return crypto
    .createHash("sha256")
    .update(JSON.stringify(share))
    .digest("hex")
    .slice(0, 16);
}

module.exports = {
  splitSecret,
  reconstructSecret,
  encryptText,
  decryptText,
  unwrapDataKey,
  hashShare,
};
