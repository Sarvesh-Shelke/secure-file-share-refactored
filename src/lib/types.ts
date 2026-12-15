export interface User {
  id: string;
  username: string;
  salt: ArrayBuffer;
  passwordHash: ArrayBuffer;
  /** SPKI-encoded RSA public key */
  publicKey: ArrayBuffer;
  /** PKCS8 private key encrypted under master key (AES-GCM wrapped) */
  encryptedPrivateKey: ArrayBuffer;
  createdAt: number;
}

export interface FileRecord {
  id: string;
  ownerId: string;
  name: string;
  size: number;
  mimeType: string;
  ciphertext: ArrayBuffer;
  iv: ArrayBuffer;
  /** AES file key wrapped under owner's master key */
  wrappedKey: ArrayBuffer;
  createdAt: number;
}

export interface ShareRecord {
  fileId: string;
  userId: string;
  /** AES file key RSA-OAEP encrypted under recipient's public key */
  wrappedKey: ArrayBuffer;
  createdAt: number;
}

export interface Session {
  userId: string;
  username: string;
  masterKey: CryptoKey;
  privateKey: CryptoKey;
}

export interface FileListItem {
  id: string;
  name: string;
  size: number;
  mimeType: string;
  createdAt: number;
  ownerId: string;
  ownerUsername?: string;
  isOwner: boolean;
  sharedWith: { userId: string; username: string }[];
}

export type ToastType = "success" | "error" | "info";

export interface ToastMessage {
  id: string;
  type: ToastType;
  text: string;
}
