import { NextResponse } from "next/server";
import { initiate } from "paj_ramp";
import {
  ensureSDKInitialized,
  getBusinessApiKey,
  toErrorPayload,
} from "@/lib/paj-server";

interface InitiateRequestBody {
  recipient?: string;
}

export async function POST(request: Request) {
  try {
    ensureSDKInitialized();

    const body = (await request.json()) as InitiateRequestBody;
    const recipient = body.recipient?.trim();
    if (!recipient) {
      return NextResponse.json(
        { error: "recipient is required." },
        { status: 400 },
      );
    }

    const initiated = await initiate(recipient, getBusinessApiKey());
    return NextResponse.json(initiated);
  } catch (error) {
    const { message, status } = toErrorPayload(
      error,
      "Failed to initiate PAJ session.",
    );
    return NextResponse.json({ error: message }, { status });
  }
}
