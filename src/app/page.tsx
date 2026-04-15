"use client";

import { useMemo, useState } from "react";

const TRADE_FEE_PERCENT = 1;
const TRADE_FEE_RATE = TRADE_FEE_PERCENT / 100;
const CURRENCIES = ["NGN", "GHS", "TZS", "KES", "ZAR", "USD"] as const;
const CHAINS = ["SOLANA", "MONAD"] as const;

interface Bank {
  id: string;
  code: string;
  name: string;
  country: string;
}

interface ResolvedBankAccount {
  accountName: string;
  accountNumber: string;
  bank: {
    id: string;
    name: string;
  };
}

interface OfframpOrder {
  id: string;
  address: string;
  mint: string;
  currency: string;
  amount: number;
  fiatAmount: number;
  rate: number;
  fee: number;
}

interface OfframpOrderResponse {
  order: OfframpOrder;
  calculatedFee: number;
  appliedFeePercent: number;
}

async function postJSON<T>(url: string, body: Record<string, unknown>) {
  const response = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });

  const data = (await response.json().catch(() => ({}))) as {
    error?: string;
  } & T;

  if (!response.ok) {
    throw new Error(data.error || "Request failed.");
  }

  return data;
}

export default function Home() {
  const [recipient, setRecipient] = useState("");
  const [otp, setOtp] = useState("");
  const [sessionToken, setSessionToken] = useState("");

  const [banks, setBanks] = useState<Bank[]>([]);
  const [selectedBankId, setSelectedBankId] = useState("");
  const [accountNumber, setAccountNumber] = useState("");
  const [resolvedAccount, setResolvedAccount] =
    useState<ResolvedBankAccount | null>(null);

  const [mint, setMint] = useState("");
  const [amount, setAmount] = useState("");
  const [currency, setCurrency] =
    useState<(typeof CURRENCIES)[number]>("NGN");
  const [chain, setChain] = useState<(typeof CHAINS)[number]>("SOLANA");
  const [description, setDescription] = useState("");

  const [isInitiating, setIsInitiating] = useState(false);
  const [isVerifying, setIsVerifying] = useState(false);
  const [isLoadingBanks, setIsLoadingBanks] = useState(false);
  const [isResolvingAccount, setIsResolvingAccount] = useState(false);
  const [isCreatingOrder, setIsCreatingOrder] = useState(false);

  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [createdOrder, setCreatedOrder] = useState<OfframpOrderResponse | null>(
    null,
  );

  const estimatedFee = useMemo(() => {
    const parsedAmount = Number(amount);
    if (!Number.isFinite(parsedAmount) || parsedAmount <= 0) {
      return 0;
    }
    return Number((parsedAmount * TRADE_FEE_RATE).toFixed(8));
  }, [amount]);


  const setFeedback = (nextMessage: string | null, nextError: string | null) => {
    setMessage(nextMessage);
    setError(nextError);
  };

  const handleInitiateSession = async () => {
    try {
      setIsInitiating(true);
      setFeedback(null, null);

      await postJSON("/api/paj/session/initiate", { recipient });
      setFeedback("OTP sent. Check your email or phone.", null);
    } catch (caughtError) {
      setFeedback(
        null,
        caughtError instanceof Error
          ? caughtError.message
          : "Failed to initiate session.",
      );
    } finally {
      setIsInitiating(false);
    }
  };

  const handleVerifySession = async () => {
    try {
      setIsVerifying(true);
      setFeedback(null, null);

      const verification = await postJSON<{ token: string }>(
        "/api/paj/session/verify",
        { recipient, otp },
      );

      setSessionToken(verification.token);
      setFeedback("Session verified. You can now access bank off-ramp.", null);
    } catch (caughtError) {
      setFeedback(
        null,
        caughtError instanceof Error
          ? caughtError.message
          : "Failed to verify session.",
      );
    } finally {
      setIsVerifying(false);
    }
  };

  const handleLoadBanks = async () => {
    try {
      setIsLoadingBanks(true);
      setFeedback(null, null);

      const result = await postJSON<{ banks: Bank[] }>("/api/paj/offramp/banks", {
        sessionToken,
      });
      setBanks(result.banks);
      setFeedback(`Loaded ${result.banks.length} bank(s).`, null);
    } catch (caughtError) {
      setFeedback(
        null,
        caughtError instanceof Error
          ? caughtError.message
          : "Failed to fetch banks.",
      );
    } finally {
      setIsLoadingBanks(false);
    }
  };

  const handleResolveAccount = async () => {
    try {
      setIsResolvingAccount(true);
      setFeedback(null, null);

      const resolved = await postJSON<ResolvedBankAccount>(
        "/api/paj/offramp/resolve-account",
        {
          sessionToken,
          bankId: selectedBankId,
          accountNumber,
        },
      );

      setResolvedAccount(resolved);
      setFeedback("Bank account resolved successfully.", null);
    } catch (caughtError) {
      setResolvedAccount(null);
      setFeedback(
        null,
        caughtError instanceof Error
          ? caughtError.message
          : "Failed to resolve bank account.",
      );
    } finally {
      setIsResolvingAccount(false);
    }
  };

  const handleCreateOfframpOrder = async () => {
    try {
      setIsCreatingOrder(true);
      setFeedback(null, null);

      const parsedAmount = Number(amount);
      if (!Number.isFinite(parsedAmount) || parsedAmount <= 0) {
        throw new Error("Enter a valid trade amount.");
      }

      const result = await postJSON<OfframpOrderResponse>(
        "/api/paj/offramp/order",
        {
          sessionToken,
          bankId: selectedBankId,
          accountNumber,
          currency,
          amount: parsedAmount,
          mint,
          chain,
          description: description || undefined,
        },
      );

      setCreatedOrder(result);
      setFeedback(
        `Order created. ${result.appliedFeePercent}% fee applied (${result.calculatedFee}).`,
        null,
      );
    } catch (caughtError) {
      setCreatedOrder(null);
      setFeedback(
        null,
        caughtError instanceof Error
          ? caughtError.message
          : "Failed to create off-ramp order.",
      );
    } finally {
      setIsCreatingOrder(false);
    }
  };

  return (
    <div className="min-h-screen bg-zinc-100 text-zinc-900">
      <main className="mx-auto flex w-full max-w-4xl flex-col gap-6 px-4 py-10">
        <header className="rounded-2xl border border-zinc-200 bg-white p-6 shadow-sm">
          <h1 className="text-2xl font-semibold">FastMoney PAJ Off-ramp</h1>
          <p className="mt-2 text-sm text-zinc-600">
            Trade fee is enforced at <strong>{TRADE_FEE_PERCENT}%</strong> per
            trade on the server before each order is submitted to PAJ.
          </p>
        </header>

        <section className="rounded-2xl border border-zinc-200 bg-white p-6 shadow-sm">
          <h2 className="text-lg font-semibold">1) Session Setup</h2>
          <p className="mt-1 text-sm text-zinc-600">
            Use your PAJ email or phone number to get OTP and verify session.
          </p>

          <div className="mt-4 grid gap-3 md:grid-cols-2">
            <label className="flex flex-col gap-1 text-sm">
              Recipient (email/phone)
              <input
                className="rounded-lg border border-zinc-300 px-3 py-2"
                value={recipient}
                onChange={(event) => setRecipient(event.target.value)}
                placeholder="your_email@example.com"
              />
            </label>
            <label className="flex flex-col gap-1 text-sm">
              OTP
              <input
                className="rounded-lg border border-zinc-300 px-3 py-2"
                value={otp}
                onChange={(event) => setOtp(event.target.value)}
                placeholder="123456"
              />
            </label>
          </div>

          <div className="mt-4 flex flex-wrap gap-3">
            <button
              type="button"
              className="rounded-lg bg-zinc-900 px-4 py-2 text-sm font-medium text-white disabled:opacity-60"
              onClick={handleInitiateSession}
              disabled={isInitiating || !recipient.trim()}
            >
              {isInitiating ? "Sending OTP..." : "Send OTP"}
            </button>
            <button
              type="button"
              className="rounded-lg bg-zinc-900 px-4 py-2 text-sm font-medium text-white disabled:opacity-60"
              onClick={handleVerifySession}
              disabled={isVerifying || !recipient.trim() || !otp.trim()}
            >
              {isVerifying ? "Verifying..." : "Verify Session"}
            </button>
          </div>

          {sessionToken ? (
            <p className="mt-4 rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-700">
              Session token ready: {sessionToken.slice(0, 16)}...
            </p>
          ) : null}
        </section>

        <section className="rounded-2xl border border-zinc-200 bg-white p-6 shadow-sm">
          <h2 className="text-lg font-semibold">2) Bank Off-ramp Flow</h2>
          <p className="mt-1 text-sm text-zinc-600">
            Fetch banks, resolve account details, then create an off-ramp order.
          </p>

          <div className="mt-4 flex flex-wrap gap-3">
            <button
              type="button"
              className="rounded-lg border border-zinc-300 px-4 py-2 text-sm font-medium disabled:opacity-60"
              onClick={handleLoadBanks}
              disabled={isLoadingBanks || !sessionToken}
            >
              {isLoadingBanks ? "Loading..." : "Load Banks"}
            </button>
          </div>

          <div className="mt-4 grid gap-3 md:grid-cols-2">
            <label className="flex flex-col gap-1 text-sm">
              Bank
              <select
                className="rounded-lg border border-zinc-300 px-3 py-2"
                value={selectedBankId}
                onChange={(event) => {
                  setSelectedBankId(event.target.value);
                  setResolvedAccount(null);
                }}
              >
                <option value="">Select a bank</option>
                {banks.map((bank) => (
                  <option key={bank.id} value={bank.id}>
                    {bank.name}
                  </option>
                ))}
              </select>
            </label>

            <label className="flex flex-col gap-1 text-sm">
              Account number
              <input
                className="rounded-lg border border-zinc-300 px-3 py-2"
                value={accountNumber}
                onChange={(event) => {
                  setAccountNumber(event.target.value);
                  setResolvedAccount(null);
                }}
                placeholder="0123456789"
              />
            </label>
          </div>

          <div className="mt-4">
            <button
              type="button"
              className="rounded-lg border border-zinc-300 px-4 py-2 text-sm font-medium disabled:opacity-60"
              onClick={handleResolveAccount}
              disabled={
                isResolvingAccount ||
                !sessionToken ||
                !selectedBankId ||
                !accountNumber.trim()
              }
            >
              {isResolvingAccount ? "Resolving..." : "Resolve Account"}
            </button>
          </div>

          {resolvedAccount ? (
            <div className="mt-4 rounded-lg border border-blue-200 bg-blue-50 p-3 text-sm text-blue-700">
              <p>
                Account name: <strong>{resolvedAccount.accountName}</strong>
              </p>
              <p>
                Bank: <strong>{resolvedAccount.bank.name}</strong>
              </p>
            </div>
          ) : null}

          <div className="mt-4 grid gap-3 md:grid-cols-2">
            <label className="flex flex-col gap-1 text-sm">
              Token mint
              <input
                className="rounded-lg border border-zinc-300 px-3 py-2"
                value={mint}
                onChange={(event) => setMint(event.target.value)}
                placeholder="token_mint_address"
              />
            </label>

            <label className="flex flex-col gap-1 text-sm">
              Trade amount
              <input
                type="number"
                className="rounded-lg border border-zinc-300 px-3 py-2"
                value={amount}
                onChange={(event) => setAmount(event.target.value)}
                min="0"
                step="any"
                placeholder="100"
              />
            </label>
          </div>

          <div className="mt-4 grid gap-3 md:grid-cols-3">
            <label className="flex flex-col gap-1 text-sm">
              Currency
              <select
                className="rounded-lg border border-zinc-300 px-3 py-2"
                value={currency}
                onChange={(event) =>
                  setCurrency(event.target.value as (typeof CURRENCIES)[number])
                }
              >
                {CURRENCIES.map((supportedCurrency) => (
                  <option key={supportedCurrency} value={supportedCurrency}>
                    {supportedCurrency}
                  </option>
                ))}
              </select>
            </label>

            <label className="flex flex-col gap-1 text-sm">
              Chain
              <select
                className="rounded-lg border border-zinc-300 px-3 py-2"
                value={chain}
                onChange={(event) =>
                  setChain(event.target.value as (typeof CHAINS)[number])
                }
              >
                {CHAINS.map((supportedChain) => (
                  <option key={supportedChain} value={supportedChain}>
                    {supportedChain}
                  </option>
                ))}
              </select>
            </label>

            <label className="flex flex-col gap-1 text-sm">
              Description (optional)
              <input
                className="rounded-lg border border-zinc-300 px-3 py-2"
                value={description}
                onChange={(event) => setDescription(event.target.value)}
                placeholder="Trade payout"
              />
            </label>
          </div>

          <p className="mt-4 text-sm text-zinc-700">
            Estimated fee ({TRADE_FEE_PERCENT}%):{" "}
            <strong>{estimatedFee || 0}</strong>
          </p>

          <div className="mt-4">
            <button
              type="button"
              className="rounded-lg bg-zinc-900 px-4 py-2 text-sm font-medium text-white disabled:opacity-60"
              onClick={handleCreateOfframpOrder}
              disabled={
                isCreatingOrder ||
                !sessionToken ||
                !selectedBankId ||
                !accountNumber.trim() ||
                !mint.trim() ||
                !amount
              }
            >
              {isCreatingOrder ? "Creating Order..." : "Create Off-ramp Order"}
            </button>
          </div>

          {createdOrder ? (
            <div className="mt-4 rounded-lg border border-zinc-200 bg-zinc-50 p-4 text-sm">
              <p className="font-semibold">Order created successfully</p>
              <p className="mt-2">Order ID: {createdOrder.order.id}</p>
              <p>Deposit address: {createdOrder.order.address}</p>
              <p>
                Pay token amount: {createdOrder.order.amount}{" "}
                {createdOrder.order.currency}
              </p>
              <p>Receive fiat amount: {createdOrder.order.fiatAmount}</p>
              <p>Rate: {createdOrder.order.rate}</p>
              <p>Fee charged: {createdOrder.order.fee}</p>
            </div>
          ) : null}
        </section>

        {message ? (
          <p className="rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-700">
            {message}
          </p>
        ) : null}

        {error ? (
          <p className="rounded-lg border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700">
            {error}
          </p>
        ) : null}
      </main>
    </div>
  );
}
