import {
  generateFileKey,
  encryptData,
  decryptData,
  exportRawKey,
  importRawKey,
  aesWrap,
  aesUnwrap,
  rsaWrap,
  rsaUnwrap,
  importPublicKey,
  generateId,
} from "./crypto";
import {
  saveFile,
  getFile,
  getFilesByOwner,
  deleteFile as dbDeleteFile,
  addShare,
  removeShare,
  getSharesForFile,
  getSharesForUser,
  getShare,
  getUserById,
  getUserByUsername,
} from "./db";
import { MAX_FILE_SIZE } from "./constants";
import type { FileListItem, FileRecord, Session } from "./types";

export async function uploadFile(
  session: Session,
  file: File
): Promise<void> {
  if (file.size > MAX_FILE_SIZE) {
    throw new Error("File is larger than 25 MB.");
  }
  if (file.size === 0) {
    throw new Error("Cannot upload an empty file.");
  }

  const data = await file.arrayBuffer();
  const fileId = generateId();
  const fileKey = await generateFileKey();
  const rawFileKey = await exportRawKey(fileKey);

  const { iv, ciphertext } = await encryptData(fileKey, data, fileId);
  const wrappedKey = await aesWrap(session.masterKey, rawFileKey, fileId);

  const safeName =
    file.name
      .replace(/\\/g, "/")
      .split("/")
      .pop()
      ?.replace(/[^\x20-\x7E]/g, "")
      .slice(0, 200) || "file";

  const record: FileRecord = {
    id: fileId,
    ownerId: session.userId,
    name: safeName,
    size: file.size,
    mimeType: file.type || "application/octet-stream",
    ciphertext,
    iv,
    wrappedKey,
    createdAt: Date.now(),
  };

  await saveFile(record);
}

export async function downloadFile(
  session: Session,
  fileId: string
): Promise<{ blob: Blob; name: string }> {
  const record = await getFile(fileId);
  if (!record) throw new Error("File not found.");

  try {
    let rawFileKey: ArrayBuffer;

    if (record.ownerId === session.userId) {
      rawFileKey = await aesUnwrap(
        session.masterKey,
        record.wrappedKey,
        fileId
      );
    } else {
      const share = await getShare(fileId, session.userId);
      if (!share) throw new Error("You do not have access to this file.");
      rawFileKey = await rsaUnwrap(session.privateKey, share.wrappedKey);
    }

    const fileKey = await importRawKey(rawFileKey);
    const plain = await decryptData(
      fileKey,
      record.iv,
      record.ciphertext,
      fileId
    );
    return {
      blob: new Blob([plain], { type: record.mimeType }),
      name: record.name,
    };
  } catch (err) {
    if (err instanceof Error && err.message.includes("access")) throw err;
    throw new Error(
      "This file is missing or was tampered with, so it can't be opened."
    );
  }
}

export async function shareFile(
  session: Session,
  fileId: string,
  targetUsername: string
): Promise<void> {
  const record = await getFile(fileId);
  if (!record || record.ownerId !== session.userId) {
    throw new Error("File not found.");
  }

  const target = await getUserByUsername(targetUsername.trim().toLowerCase());
  if (!target || target.id === session.userId) {
    throw new Error("Enter another registered username.");
  }

  if (await getShare(fileId, target.id)) {
    throw new Error("Already shared with that user.");
  }

  const rawFileKey = await aesUnwrap(
    session.masterKey,
    record.wrappedKey,
    fileId
  );
  const recipientPub = await importPublicKey(target.publicKey);
  const wrappedForRecipient = await rsaWrap(recipientPub, rawFileKey);

  await addShare({
    fileId,
    userId: target.id,
    wrappedKey: wrappedForRecipient,
    createdAt: Date.now(),
  });
}

export async function revokeShare(
  session: Session,
  fileId: string,
  userId: string
): Promise<void> {
  const record = await getFile(fileId);
  if (!record || record.ownerId !== session.userId) {
    throw new Error("File not found.");
  }
  await removeShare(fileId, userId);
}

export async function removeFile(
  session: Session,
  fileId: string
): Promise<void> {
  const record = await getFile(fileId);
  if (!record || record.ownerId !== session.userId) {
    throw new Error("File not found.");
  }
  await dbDeleteFile(fileId);
}

export async function listMyFiles(session: Session): Promise<FileListItem[]> {
  const owned = await getFilesByOwner(session.userId);
  const result: FileListItem[] = [];

  for (const f of owned) {
    const shares = await getSharesForFile(f.id);
    const sharedWith = await Promise.all(
      shares.map(async (s) => {
        const u = await getUserById(s.userId);
        return { userId: s.userId, username: u?.username ?? "unknown" };
      })
    );
    result.push({
      id: f.id,
      name: f.name,
      size: f.size,
      mimeType: f.mimeType,
      createdAt: f.createdAt,
      ownerId: f.ownerId,
      isOwner: true,
      sharedWith,
    });
  }

  return result.sort((a, b) => b.createdAt - a.createdAt);
}

export async function listSharedWithMe(
  session: Session
): Promise<FileListItem[]> {
  const shares = await getSharesForUser(session.userId);
  const result: FileListItem[] = [];

  for (const s of shares) {
    const f = await getFile(s.fileId);
    if (!f) continue;
    const owner = await getUserById(f.ownerId);
    result.push({
      id: f.id,
      name: f.name,
      size: f.size,
      mimeType: f.mimeType,
      createdAt: f.createdAt,
      ownerId: f.ownerId,
      ownerUsername: owner?.username,
      isOwner: false,
      sharedWith: [],
    });
  }

  return result.sort((a, b) => b.createdAt - a.createdAt);
}

export function formatSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}
