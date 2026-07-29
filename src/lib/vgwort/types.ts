/** VG-WORT T.O.M. API types and errors. */

export interface VgWortPixelPair {
  publicIdentificationId: string;
  privateIdentificationId: string;
}

export interface OrderPixelResult {
  domain: string;
  orderDateTime: string;
  pixels: VgWortPixelPair[];
}

export interface VgWortParticipant {
  cardNumber?: string | null;
  firstName?: string | null;
  surName?: string | null;
  involvement: "AUTHOR" | "TRANSLATOR" | "PUBLISHER";
}

export interface VgWortMessagePayload {
  privateIdentificationId: string;
  shortText: string;
  plainText: string;
  urls: string[];
  participants: VgWortParticipant[];
  ownInvolvement?: "AUTHOR" | "TRANSLATOR" | "PUBLISHER" | "NO_PARTICIPATION";
  aiDisclaimerAnswer: boolean;
}

export interface VgWortMessageResult {
  ok: boolean;
  createdDate?: string | null;
  errorCode?: number | null;
  errorMessage?: string | null;
}

export interface VgWortPixelOverview {
  state: string;
  publicUID: string;
  privateUID?: string;
  orderDate?: string;
  countStarted?: boolean;
  limitReachedInYear?: Array<{ year: number; type?: string; state?: string }>;
  messageCreatedDate?: string | null;
}

export class VgWortError extends Error {
  readonly code?: number;
  readonly maxOrder?: number;

  constructor(message: string, code?: number, maxOrder?: number) {
    super(message);
    this.name = "VgWortError";
    this.code = code;
    this.maxOrder = maxOrder;
  }
}

export interface SiteVgWortConfig {
  apiKey: string;
  domain: string;
  ownInvolvement: "AUTHOR" | "TRANSLATOR" | "PUBLISHER" | "NO_PARTICIPATION";
  aiDisclaimerAnswer: boolean;
  cardNumber?: string | null;
}
