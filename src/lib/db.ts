import { openDB, type IDBPDatabase, type DBSchema } from "idb";
import { DB_NAME, DB_VERSION, STORE } from "./constants";
import type { User, FileRecord, ShareRecord } from "./types";

interface VaultDB extends DBSchema {
  users: {
    key: string;
    value: User;
    indexes: { "by-username": string };
  };
  files: {
    key: string;
    value: FileRecord;
    indexes: { "by-owner": string };
  };
  shares: {
    key: [string, string];
    value: ShareRecord;
    indexes: { "by-file": string; "by-user": string };
  };
}

let dbPromise: Promise<IDBPDatabase<VaultDB>> | null = null;

function getDB(): Promise<IDBPDatabase<VaultDB>> {
  if (!dbPromise) {
    dbPromise = openDB<VaultDB>(DB_NAME, DB_VERSION, {
      upgrade(db) {
        if (!db.objectStoreNames.contains(STORE.users)) {
          const users = db.createObjectStore(STORE.users, { keyPath: "id" });
          users.createIndex("by-username", "username", { unique: true });
        }
        if (!db.objectStoreNames.contains(STORE.files)) {
          const files = db.createObjectStore(STORE.files, { keyPath: "id" });
          files.createIndex("by-owner", "ownerId");
        }
        if (!db.objectStoreNames.contains(STORE.shares)) {
          const shares = db.createObjectStore(STORE.shares, {
            keyPath: ["fileId", "userId"],
          });
          shares.createIndex("by-file", "fileId");
          shares.createIndex("by-user", "userId");
        }
      },
    });
  }
  return dbPromise;
}

/* ── Users ─────────────────────────────────────────────── */

export async function createUser(user: User): Promise<void> {
  const db = await getDB();
  await db.add(STORE.users, user);
}

export async function getUserByUsername(
  username: string
): Promise<User | undefined> {
  const db = await getDB();
  return db.getFromIndex(STORE.users, "by-username", username.toLowerCase());
}

export async function getUserById(id: string): Promise<User | undefined> {
  const db = await getDB();
  return db.get(STORE.users, id);
}

export async function listUsernames(): Promise<string[]> {
  const db = await getDB();
  const all = await db.getAll(STORE.users);
  return all.map((u) => u.username);
}

/* ── Files ─────────────────────────────────────────────── */

export async function saveFile(record: FileRecord): Promise<void> {
  const db = await getDB();
  await db.put(STORE.files, record);
}

export async function getFile(id: string): Promise<FileRecord | undefined> {
  const db = await getDB();
  return db.get(STORE.files, id);
}

export async function getFilesByOwner(ownerId: string): Promise<FileRecord[]> {
  const db = await getDB();
  return db.getAllFromIndex(STORE.files, "by-owner", ownerId);
}

export async function deleteFile(id: string): Promise<void> {
  const db = await getDB();
  const tx = db.transaction([STORE.files, STORE.shares], "readwrite");
  await tx.objectStore(STORE.files).delete(id);
  const shareKeys = await tx
    .objectStore(STORE.shares)
    .index("by-file")
    .getAllKeys(id);
  await Promise.all(
    shareKeys.map((k) => tx.objectStore(STORE.shares).delete(k))
  );
  await tx.done;
}

/* ── Shares ────────────────────────────────────────────── */

export async function addShare(share: ShareRecord): Promise<void> {
  const db = await getDB();
  await db.put(STORE.shares, share);
}

export async function removeShare(
  fileId: string,
  userId: string
): Promise<void> {
  const db = await getDB();
  await db.delete(STORE.shares, [fileId, userId]);
}

export async function getSharesForFile(
  fileId: string
): Promise<ShareRecord[]> {
  const db = await getDB();
  return db.getAllFromIndex(STORE.shares, "by-file", fileId);
}

export async function getSharesForUser(
  userId: string
): Promise<ShareRecord[]> {
  const db = await getDB();
  return db.getAllFromIndex(STORE.shares, "by-user", userId);
}

export async function getShare(
  fileId: string,
  userId: string
): Promise<ShareRecord | undefined> {
  const db = await getDB();
  return db.get(STORE.shares, [fileId, userId]);
}
