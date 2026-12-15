# Vault — Secure File Share (Client-Side)

Industrial-minimal, fully client-side secure file sharing application.

Built with **Next.js (App Router)**, **TypeScript**, **Tailwind CSS**, **Web Crypto API**, and **IndexedDB**. Deployable as a static site on Vercel.

## Features

- User registration and login (PBKDF2 password hashing)
- AES-256-GCM file encryption / decryption
- Per-file random keys wrapped under the user’s master key
- Secure sharing via RSA-OAEP (2048-bit) key pairs
- Access revocation and file deletion
- 25 MB upload limit
- Responsive, accessible dark UI

## Security Model

| Property | Implementation |
|---|---|
| Password hashing | PBKDF2-SHA-256, 310 000 iterations, random 16-byte salt |
| Master key | Derived from password; never persisted |
| File encryption | AES-256-GCM with random 12-byte IV; file ID as AAD |
| Key wrapping (owner) | AES-GCM under master key |
| Key wrapping (share) | RSA-OAEP under recipient’s public key |
| Private keys | Stored encrypted under master key in IndexedDB |
| Session | CryptoKeys live only in memory; re-login required after refresh |

**Browser-only limitations**

- All data resides in the user’s browser (IndexedDB). Clearing site data destroys everything.
- There is no server, no multi-device sync, and no recovery if the password is forgotten.
- Sharing works only between accounts registered in the same browser origin.
- XSS in the hosting origin can access decrypted material while a session is active. Deploy only over HTTPS with a strict CSP.

## Quick Start

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Production Build

```bash
npm run build
```

Output is written to `out/` (static export). Serve with any static host or deploy to Vercel:

```bash
npx vercel --prod
```

No environment variables or server-side configuration are required.

## Project Structure

```
src/
├── app/                  # Next.js App Router pages
│   ├── layout.tsx
│   ├── page.tsx
│   ├── login/
│   ├── register/
│   └── dashboard/
├── components/           # UI and feature components
│   ├── ui/               # Button, Input, Toast
│   ├── AuthForm.tsx
│   ├── FileUpload.tsx
│   ├── FileList.tsx
│   └── Header.tsx
└── lib/                  # Core logic
    ├── crypto.ts         # Web Crypto helpers
    ├── db.ts             # IndexedDB (idb)
    ├── auth.ts           # Registration / login
    ├── files.ts          # Upload / download / share
    ├── types.ts
    ├── constants.ts
    ├── session-context.tsx
    └── toast-context.tsx
```

## Demo Flow

1. Register user **alice**, then log out.
2. Register user **bob**, then log out.
3. Log in as alice → upload a file → share with **bob**.
4. Log in as bob → download the shared file.
5. Log in as alice → revoke bob’s access → bob can no longer download.

## License

MIT
