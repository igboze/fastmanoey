import { NextResponse } from "next/server";
import { Chain, createOnrampOrder } from "paj_ramp";
import {
  TRADE_FEE_PERCENT,
  calculateTradeFee,
  ensureSDKInitialized,
  getWebhookURL,
  parseCurrency,
  parsePositiveNumber,
  toErrorPayload,
} from "@/lib/paj-server";

interface OnrampOrderRequestBody {
  sessionToken?: string;
  recipient?: string;
  currency?: string;
  amount?: number | string;
  fiatAmount?: number | string;
  mint?: string;
  chain?: string;
  webhookURL?: string;
}

export async function POST(request: Request) {
  try {
    ensureSDKInitialized();

    const body = (await request.json()) as OnrampOrderRequestBody;
    const sessionToken = body.sessionToken?.trim();
    const recipient = body.recipient?.trim();
    const mint = body.mint?.trim();

    if (!sessionToken || !recipient || !mint) {
      return NextResponse.json(
        { error: "sessionToken, recipient and mint are required." },
        { status: 400 },
      );
    }

    const currency = parseCurrency(body.currency);
    if (!currency) {
      return NextResponse.json({ error: "A valid currency is required." }, { status: 400 });
    }

    const amount = parsePositiveNumber(body.amount);
    const fiatAmount = parsePositiveNumber(body.fiatAmount);
    const feeBaseAmount = amount ?? fiatAmount;

    if (!feeBaseAmount) {
      return NextResponse.json(
        { error: "Provide either amount or fiatAmount." },
        { status: 400 },
      );
    }

    const fee = calculateTradeFee(feeBaseAmount);
    const chain = body.chain === Chain.MONAD ? Chain.MONAD : Chain.SOLANA;
    const webhookURL = body.webhookURL?.trim() || getWebhookURL();

    const order = await createOnrampOrder(
      {
        recipient,
        currency,
        amount,
        fiatAmount,
        mint,
        chain,
        webhookURL,
        fee,
      },
      sessionToken,
    );

    return NextResponse.json({
      order,
      calculatedFee: fee,
      appliedFeePercent: TRADE_FEE_PERCENT,
    });
  } catch (error) {
    const { message, status } = toErrorPayload(
      error,
      "Failed to create on-ramp order.",
    );
    return NextResponse.json({ error: message }, { status });
  }
}
