const MONEY_RE = /^-?\d{1,10}(\.\d{1,2})?$/;

/**
 * Converts a decimal rupee string (e.g. "1250.50") to integer paisa to prevent float errors.
 */
export function toPaisa(amount: string | number): bigint {
  const str = typeof amount === "number" ? amount.toFixed(2) : amount.trim();
  if (!MONEY_RE.test(str)) {
    throw new Error(`Invalid monetary amount: ${str}`);
  }
  const negative = str.startsWith("-");
  const unsigned = negative ? str.slice(1) : str;
  const [rupeesStr = "0", paisaStr = ""] = unsigned.split(".");
  const paisaPadded = paisaStr.padEnd(2, "0").slice(0, 2);
  const total = BigInt(rupeesStr) * 100n + BigInt(paisaPadded);
  return negative ? -total : total;
}

export function fromPaisa(paisa: bigint): string {
  const negative = paisa < 0n;
  const abs = negative ? -paisa : paisa;
  const rupees = abs / 100n;
  const rem = (abs % 100n).toString().padStart(2, "0");
  return `${negative ? "-" : ""}${rupees.toString()}.${rem}`;
}

export function formatInr(paisa: bigint): string {
  const negative = paisa < 0n;
  const abs = negative ? -paisa : paisa;
  const value = Number(abs) / 100;
  const formatted = new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(value);
  return negative ? `-${formatted}` : formatted;
}

export interface FeeLedgerMathEntry {
  entryType: "due" | "concession" | "receipt" | "reversal";
  amount: string;
  reversesEntryType?: "due" | "concession" | "receipt" | null;
}

/**
 * Computes exact net balance due in paisa from immutable ledger entries.
 * - `due` increases balance (+)
 * - `concession` and `receipt` decrease balance (-)
 * - `reversal` negates the effect of its target entry type
 */
export function calculateFeeBalancePaisa(
  entries: ReadonlyArray<FeeLedgerMathEntry>,
): bigint {
  let balance = 0n;
  for (const e of entries) {
    const amt = toPaisa(e.amount);
    if (e.entryType === "due") {
      balance += amt;
    } else if (e.entryType === "concession" || e.entryType === "receipt") {
      balance -= amt;
    } else if (e.entryType === "reversal") {
      if (e.reversesEntryType === "due") {
        balance -= amt;
      } else if (
        e.reversesEntryType === "concession" ||
        e.reversesEntryType === "receipt"
      ) {
        balance += amt;
      }
    }
  }
  return balance;
}
