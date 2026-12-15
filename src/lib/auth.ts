import {
  deriveMasterKey,
  hashPassword,
  buffersEqual,
  randomBytes,
  generateId,
  generateKeyPair,
  exportPublicKey,
  exportPrivateKey,
  importPrivateKey,
  aesWrap,
  aesUnwrap,
} from "./crypto";
import { createUser, getUserByUsername } from "./db";
import { MIN_USERNAME_LENGTH, MIN_PASSWORD_LENGTH } from "./constants";
import type { Session, User } from "./types";

const SESSION_KEY = "vault_session";

export function validateUsername(username: string): string | null {
  const u = username.trim().toLowerCase();
  if (u.length < MIN_USERNAME_LENGTH) {
    return `Username must be at least ${MIN_USERNAME_LENGTH} characters.`;
  }
  if (!/^[a-z0-9_]+$/.test(u)) {
    return "Username may only contain letters, numbers, and underscores.";
  }
  return null;
}

export function validatePassword(password: string): string | null {
  if (password.length < MIN_PASSWORD_LENGTH) {
    return `Password must be at least ${MIN_PASSWORD_LENGTH} characters.`;
  }
  return null;
}

export async function register(
  username: string,
  password: string
): Promise<Session> {
  const nameError = validateUsername(username);
  if (nameError) throw new Error(nameError);
  const passError = validatePassword(password);
  if (passError) throw new Error(passError);

  const normalized = username.trim().toLowerCase();
  if (await getUserByUsername(normalized)) {
    throw new Error("That username is taken.");
  }

  const salt = randomBytes(16).buffer as ArrayBuffer;
  const passwordHash = await hashPassword(password, salt);
  const masterKey = await deriveMasterKey(password, salt);

  const keyPair = await generateKeyPair();
  const publicKey = await exportPublicKey(keyPair.publicKey);
  const rawPrivate = await exportPrivateKey(keyPair.privateKey);
  const encryptedPrivateKey = await aesWrap(masterKey, rawPrivate, "privkey");

  const user: User = {
    id: generateId(),
    username: normalized,
    salt,
    passwordHash,
    publicKey,
    encryptedPrivateKey,
    createdAt: Date.now(),
  };

  await createUser(user);

  const session: Session = {
    userId: user.id,
    username: user.username,
    masterKey,
    privateKey: keyPair.privateKey,
  };
  persistSessionMeta(session);
  return session;
}

export async function login(
  username: string,
  password: string
): Promise<Session> {
  const normalized = username.trim().toLowerCase();
  const user = await getUserByUsername(normalized);
  if (!user) throw new Error("Wrong username or password.");

  const candidate = await hashPassword(password, user.salt);
  if (!buffersEqual(candidate, user.passwordHash)) {
    throw new Error("Wrong username or password.");
  }

  const masterKey = await deriveMasterKey(password, user.salt);
  const rawPrivate = await aesUnwrap(
    masterKey,
    user.encryptedPrivateKey,
    "privkey"
  );
  const privateKey = await importPrivateKey(rawPrivate);

  const session: Session = {
    userId: user.id,
    username: user.username,
    masterKey,
    privateKey,
  };
  persistSessionMeta(session);
  return session;
}

function persistSessionMeta(session: Session): void {
  sessionStorage.setItem(
    SESSION_KEY,
    JSON.stringify({ userId: session.userId, username: session.username })
  );
}

export function clearSession(): void {
  sessionStorage.removeItem(SESSION_KEY);
}

export function getSessionMeta(): { userId: string; username: string } | null {
  const raw = sessionStorage.getItem(SESSION_KEY);
  if (!raw) return null;
  try {
    return JSON.parse(raw) as { userId: string; username: string };
  } catch {
    return null;
  }
}
