import { Environment, Currency, initializeSDK } from "paj_ramp";

const ENVIRONMENT_MAP: Record<string, Environment> = {
  local: Environment.Local,
  staging: Environment.Staging,
  production: Environment.Production,
};

let sdkInitialized = false;

export const TRADE_FEE_PERCENT = 1;
const TRADE_FEE_RATE = TRADE_FEE_PERCENT / 100;

interface APIErrorShape {
  message?: string;
  error?: string;
}

interface APIErrorResponse {
  status?: number;
  data?: APIErrorShape | string;
}

interface APIError {
  response?: APIErrorResponse;
  message?: string;
}

export function ensureSDKInitialized() {
  if (sdkInitialized) {
    return;
  }

  const environment = process.env.PAJ_ENVIRONMENT?.toLowerCase() ?? "staging";
  initializeSDK(ENVIRONMENT_MAP[environment] ?? Environment.Staging);
  sdkInitialized = true;
}

export function getBusinessApiKey() {
  const apiKey = process.env.PAJ_BUSINESS_API_KEY?.trim();
  if (!apiKey) {
    throw new Error("PAJ_BUSINESS_API_KEY is not configured.");
  }

  return apiKey;
}

export function getWebhookURL() {
  const webhookURL = process.env.PAJ_WEBHOOK_URL?.trim();
  if (!webhookURL) {
    throw new Error("PAJ_WEBHOOK_URL is not configured.");
  }

  return webhookURL;
}

export function parsePositiveNumber(value: unknown) {
  if (value === undefined || value === null || value === "") {
    return undefined;
  }

  const parsedValue = typeof value === "number" ? value : Number(value);
  if (!Number.isFinite(parsedValue) || parsedValue <= 0) {
    return undefined;
  }

  return parsedValue;
}

export function parseCurrency(value: unknown): Currency | undefined {
  if (typeof value !== "string") {
    return undefined;
  }

  const normalized = value.toUpperCase();
  if (!(normalized in Currency)) {
    return undefined;
  }

  return Currency[normalized as keyof typeof Currency];
}

export function calculateTradeFee(baseAmount: number) {
  if (!Number.isFinite(baseAmount) || baseAmount <= 0) {
    throw new Error("Trade amount must be greater than zero.");
  }

  return Number((baseAmount * TRADE_FEE_RATE).toFixed(8));
}

export function toErrorPayload(
  error: unknown,
  fallbackMessage: string,
): { message: string; status: number } {
  if (!error || typeof error !== "object") {
    return { message: fallbackMessage, status: 500 };
  }

  const typedError = error as APIError;
  const responseStatus =
    typeof typedError.response?.status === "number"
      ? typedError.response.status
      : 500;

  if (typeof typedError.response?.data === "string") {
    return {
      message: typedError.response.data || fallbackMessage,
      status: responseStatus,
    };
  }

  if (
    typedError.response?.data &&
    typeof typedError.response.data === "object"
  ) {
    const message =
      typedError.response.data.message ?? typedError.response.data.error;
    if (message) {
      return { message, status: responseStatus };
    }
  }

  if (typedError.message) {
    return { message: typedError.message, status: responseStatus };
  }

  return { message: fallbackMessage, status: responseStatus };
}
