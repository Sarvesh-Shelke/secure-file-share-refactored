export const APP_NAME = "Vault";
export const MAX_FILE_SIZE = 25 * 1024 * 1024; // 25 MB
export const MIN_USERNAME_LENGTH = 3;
export const MIN_PASSWORD_LENGTH = 8;
export const PBKDF2_ITERATIONS = 310_000;
export const DB_NAME = "secure-file-share";
export const DB_VERSION = 1;

export const STORE = {
  users: "users",
  files: "files",
  shares: "shares",
} as const;
