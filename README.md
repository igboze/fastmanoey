# FastMoney (PAJ Ramp Integration)

FastMoney is a Next.js app that integrates with `paj_ramp` for session auth, bank off-ramp, and trade execution.

## Features

- PAJ session initiation + OTP verification
- Bank list retrieval and account resolution
- Off-ramp order creation to bank accounts
- **1% fee applied server-side on every trade request**
- Optional on-ramp order API endpoint with the same fee logic

## Environment Variables

Copy `.env.example` to `.env.local` and set values:

```bash
PAJ_BUSINESS_API_KEY=your_business_api_key
PAJ_ENVIRONMENT=staging
PAJ_WEBHOOK_URL=https://your-domain.com/api/paj/webhook
```

## Local Development

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Smoke Test (OTP → Bank Off-ramp)

With the dev server running, execute:

```bash
pwsh -File scripts/paj-smoke-test.ps1
```

The script walks through:
1. Session initiate (OTP sent)
2. Session verify (OTP input)
3. Bank fetch
4. Bank account resolve
5. Off-ramp order creation (with 1% server-side fee)

## API Endpoints

- `POST /api/paj/session/initiate`
- `POST /api/paj/session/verify`
- `POST /api/paj/offramp/banks`
- `POST /api/paj/offramp/resolve-account`
- `POST /api/paj/offramp/order`
- `POST /api/paj/onramp/order`

## Deploy to Vercel

1. Push this project to GitHub
2. Import repository in Vercel
3. Configure environment variables from `.env.example`
4. Deploy
