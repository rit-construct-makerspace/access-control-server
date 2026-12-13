import type { CurrencySource } from "./currency/types.js";

/**
 * Atrium facade. The real implementation lives in the optional, private `atrium-integration`
 * git submodule. Set ATRIUM_PROVIDER="real" to use it; otherwise (unset or "mock") the
 * in-tree mock is used, which needs no submodule.
 */

export type Error
  = { type: "Ok" }
  | { type: "UserNotFound", user: string }
  | { type: "SomethingElse", desc: string };

export type ChargeResult = { success: boolean, atxid: number, refid: number };

export interface AtriumApi {
  pingAtrium(): Promise<boolean | Error>;
  getRitEmailByUID(origin: CurrencySource, universityId: string): Promise<string | undefined>;
  generateAtriumToken(uid: string): Promise<string | Error>;
  reverseCharge(origin: CurrencySource, originalLedgerEntryId: number, thisEntryId: number): Promise<Error | ChargeResult>;
  adjustBalanceIfPossible(origin: CurrencySource, username: string, correspondingAccount: number, deltaCents: number, description: string, transactionEntryId: number): Promise<Error | ChargeResult>;
  getBalance(username: string): Promise<number | Error>;
}

// Specifiers are variables so tsc does not require the optional submodule to exist
const REAL_MODULE = "./atrium-integration/atrium.js";
const MOCK_MODULE = "./mock-atrium-integration/atrium.js";

let implPromise: Promise<AtriumApi> | undefined;

// Loaded lazily so the env is read after dotenv has run
function loadImpl(): Promise<AtriumApi> {
  if (implPromise === undefined) {
    const provider = (process.env.ATRIUM_PROVIDER ?? "mock").trim().toLowerCase();
    if (provider === "real") {
      implPromise = import(REAL_MODULE).catch((e) => {
        throw new (globalThis.Error)(
          `ATRIUM_PROVIDER=real but the atrium-integration submodule could not be loaded. ` +
          `Run "git submodule update --init server/src/integrations/atrium-integration" and rebuild. (${e})`
        );
      });
    } else if (provider === "mock") {
      implPromise = import(MOCK_MODULE);
    } else {
      throw new (globalThis.Error)(`Invalid ATRIUM_PROVIDER "${provider}". Use "real" or "mock".`);
    }
  }
  return implPromise!;
}

export const pingAtrium: AtriumApi["pingAtrium"] = async (...a) => (await loadImpl()).pingAtrium(...a);
export const getRitEmailByUID: AtriumApi["getRitEmailByUID"] = async (...a) => (await loadImpl()).getRitEmailByUID(...a);
export const generateAtriumToken: AtriumApi["generateAtriumToken"] = async (...a) => (await loadImpl()).generateAtriumToken(...a);
export const reverseCharge: AtriumApi["reverseCharge"] = async (...a) => (await loadImpl()).reverseCharge(...a);
export const adjustBalanceIfPossible: AtriumApi["adjustBalanceIfPossible"] = async (...a) => (await loadImpl()).adjustBalanceIfPossible(...a);
export const getBalance: AtriumApi["getBalance"] = async (...a) => (await loadImpl()).getBalance(...a);
