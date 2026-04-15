import { NextResponse } from "next/server";
import { verify } from "paj_ramp";
import {
  ensureSDKInitialized,
  getBusinessApiKey,
  toErrorPayload,
} from "@/lib/paj-server";

interface DevicePayload {
  uuid?: string;
  device?: string;
  os?: string;
  browser?: string;
  ip?: string;
}

interface VerifyRequestBody {
  recipient?: string;
  otp?: string;
  device?: DevicePayload;
}

export async function POST(request: Request) {
  try {
    ensureSDKInitialized();

    const body = (await request.json()) as VerifyRequestBody;
    const recipient = body.recipient?.trim();
    const otp = body.otp?.trim();
    if (!recipient || !otp) {
      return NextResponse.json(
        { error: "recipient and otp are required." },
        { status: 400 },
      );
    }

    const devicePayload = {
      uuid: body.device?.uuid ?? crypto.randomUUID(),
      device: body.device?.device ?? "FastMoney Web",
      os: body.device?.os ?? "Unknown",
      browser: body.device?.browser ?? "Unknown",
      ip: body.device?.ip ?? "0.0.0.0",
    };

    const verified = await verify(
      recipient,
      otp,
      devicePayload,
      getBusinessApiKey(),
    );

    return NextResponse.json({
      recipient: verified.recipient,
      isActive: verified.isActive,
      expiresAt: verified.expiresAt,
      token: verified.token,
    });
  } catch (error) {
    const { message, status } = toErrorPayload(
      error,
      "Failed to verify PAJ session.",
    );
    return NextResponse.json({ error: message }, { status });
  }
}
