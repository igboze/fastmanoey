import { NextResponse } from "next/server";
import { getBanks } from "paj_ramp";
import { ensureSDKInitialized, toErrorPayload } from "@/lib/paj-server";

interface GetBanksRequestBody {
  sessionToken?: string;
}

export async function POST(request: Request) {
  try {
    ensureSDKInitialized();

    const body = (await request.json()) as GetBanksRequestBody;
    const sessionToken = body.sessionToken?.trim();
    if (!sessionToken) {
      return NextResponse.json(
        { error: "sessionToken is required." },
        { status: 400 },
      );
    }

    const banks = await getBanks(sessionToken);
    return NextResponse.json({ banks });
  } catch (error) {
    const { message, status } = toErrorPayload(
      error,
      "Failed to fetch banks.",
    );
    return NextResponse.json({ error: message }, { status });
  }
}
