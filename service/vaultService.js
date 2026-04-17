const crypto = require("crypto");
const secrets = require("secrets.js-grempe");
const bip39 = require("bip39");
const hdkey = require("hdkey");
const sjcl = require("sjcl");

class VaultService {
  constructor() {}

  decryptSJCLPrivateKey(encryptedKey, password) {
    try {
      return sjcl.decrypt(password, JSON.stringify(encryptedKey));
    } catch (err) {
      throw new Error(
        "Failed to decrypt private key: wrong password or corrupted key",
      );
    }
  }

  rsaDecryptHybrid(payload, privateKey) {
    try {
      const aesKey = crypto.privateDecrypt(
        {
          key: privateKey,
          padding: crypto.constants.RSA_PKCS1_OAEP_PADDING,
          oaepHash: "sha256",
        },
        Buffer.from(payload.encryptedKey, "base64"),
      );

      const decipher = crypto.createDecipheriv(
        "aes-256-gcm",
        aesKey,
        Buffer.from(payload.iv, "base64"),
      );
      decipher.setAuthTag(Buffer.from(payload.tag, "base64"));

      return Buffer.concat([
        decipher.update(Buffer.from(payload.data, "base64")),
        decipher.final(),
      ]);
    } catch (err) {
      throw new Error("Hybrid decryption failed: " + err.message);
    }
  }

  recoverVault({ backupFiles, encryptedPrivateKey, privateKeyPassword }) {
    if (!backupFiles || backupFiles.length < 2) {
      throw new Error("Two backup files are required");
    }
    if (!encryptedPrivateKey || !privateKeyPassword) {
      throw new Error("RSA private key and password are required");
    }

    // STEP 1: Decrypt RSA private key
    const rsaPrivateKeyPem = this.decryptSJCLPrivateKey(
      encryptedPrivateKey,
      privateKeyPassword,
    );

    // STEP 2: Decrypt Shamir shares
    const decryptedShares = [];
    for (const file of backupFiles) {
      if (!file.key_parts) {
        throw new Error("Backup file is missing key_parts");
      }

      for (const part of file.key_parts) {
        const shareBuffer = this.rsaDecryptHybrid(
          part.payload,
          rsaPrivateKeyPem,
        );
        decryptedShares.push(shareBuffer.toString("utf8"));
      }
    }

    if (decryptedShares.length < 2) {
      throw new Error("Not enough shares to recover entropy");
    }

    // STEP 3: Reconstruct entropy
    const entropyHex = secrets.combine(decryptedShares);
    const mnemonic = bip39.entropyToMnemonic(entropyHex);

    if (!bip39.validateMnemonic(mnemonic)) {
      throw new Error("Recovered mnemonic is invalid");
    }

    // STEP 4: Generate HD wallet root key
    const seed = bip39.mnemonicToSeedSync(mnemonic);
    const root = hdkey.fromMasterSeed(seed);

    return root.privateExtendedKey
  }

  generateRsaKeyPair(password) {
    const options = {
      modulusLength: 2048,
      publicKeyEncoding: {
        type: "pkcs1",
        format: "pem",
      },
      privateKeyEncoding: {
        type: "pkcs1",
        format: "pem",
      },
    };

    const { privateKey, publicKey } = crypto.generateKeyPairSync(
      "rsa",
      options,
    );
    const encryptedPrivateKey = sjcl.encrypt(password, privateKey, {
      ks: 256,
      mode: "gcm",
    });

    return {
      publicKey: publicKey,
      privateKey: encryptedPrivateKey,
    };
  }
}

module.exports = { VaultService };
