import { describe, it, expect, vi } from "vitest";
import { registerTRONPrompts } from "../../src/core/prompts";

function renderTransfer(args: Record<string, string>): string {
  const registerPrompt = vi.fn();
  registerTRONPrompts({ registerPrompt } as any);
  const call = registerPrompt.mock.calls.find(([name]) => name === "prepare_transfer");
  return call![2](args).messages[0].content.text;
}

describe("prepare_transfer", () => {
  it("checks the fee of a TRC20 transfer before it is sent", () => {
    const text = renderTransfer({
      tokenType: "trc20",
      recipient: "TNXoiAJ3dct8Fjg4M9fkLFh9S2v9TXc32G",
      amount: "1",
      tokenAddress: "TR7NHqjeKQxGTCi8q8ZY4pL8otSzgjLj6t",
    });
    expect(text).toContain("`estimate_energy` with address=TR7NHqjeKQxGTCi8q8ZY4pL8otSzgjLj6t");
    expect(text.indexOf("estimate_energy")).toBeLessThan(text.indexOf("transfer_trc20"));
  });

  it("does not ask for an energy estimate for TRX", () => {
    const text = renderTransfer({ tokenType: "trx", recipient: "T...", amount: "1" });
    expect(text).not.toContain("estimate_energy");
  });
});
