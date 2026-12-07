import { CurrencySource } from "../currency/types.js";

export type Error
    = { type: "Ok" }
    | { type: "UserNotFound", user: string }
    | { type: "SomethingElse", desc: string }


export async function pingAtrium(): Promise<boolean | Error> {
    return true;
}

export async function getRitEmailByUID(origin: CurrencySource, universityId: string): Promise<Error> {
    return { type: "UserNotFound", user: "uid:" + universityId };

}

export async function generateAtriumToken(uid: string): Promise<string | Error> {
    return { type: "SomethingElse", desc: "mock api" }
}

export async function reverseCharge(origin: CurrencySource, originalLedgerEntryId: number, thisEntryId: number): Promise<Error> {
    return { type: "SomethingElse", desc: "mock api" }
}
export async function adjustBalanceIfPossible(origin: CurrencySource, username: string, correspondingAccount: number, deltaCents: number, description: string, transactionEntryId: number): Promise< Error> {
    return { type: "SomethingElse", desc: "mock api" }
}
export async function getBalance(username: string): Promise<number | Error> {
    return { type: "SomethingElse", desc: "mock api" }
}