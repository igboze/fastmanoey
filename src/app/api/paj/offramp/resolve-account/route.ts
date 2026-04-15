import { NextResponse } from "next/server";
import { resolveBankAccount } from "paj_ramp";
import { ensureSDKInitialized, toErrorPayload } from "@/lib/paj-server";

interface ResolveBankRequestBody {
  sessionToken?: string;
  bankId?: string;
  accountNumber?: string;
}

export async function POST(request: Request) {
  try {
    ensureSDKInitialized();

    const body = (await request.json()) as ResolveBankRequestBody;
    const sessionToken = body.sessionToken?.trim();
    const bankId = body.bankId?.trim();
    const accountNumber = body.accountNumber?.trim();

    if (!sessionToken || !bankId || !accountNumber) {
      return NextResponse.json(
        { error: "sessionToken, bankId and accountNumber are required." },
        { status: 400 },
      );
    }

    const resolvedAccount = await resolveBankAccount(
      sessionToken,
      bankId,
      accountNumber,
    );
    return NextResponse.json(resolvedAccount);
  } catch (error) {
    const { message, status } = toErrorPayload(
      error,
      "Failed to resolve bank account.",
    );
    return NextResponse.json({ error: message }, { status });
  }
}
