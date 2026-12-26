import { describe, it, expect, vi } from "vitest";
import { estimateEnergy } from "../../../src/core/services/contracts";
import { getTronWeb } from "../../../src/core/services/clients";

vi.mock("../../../src/core/services/clients", () => ({ getTronWeb: vi.fn(), getWallet: vi.fn() }));

const TRANSFER_ABI = [
  {
    inputs: [
      { internalType: "address", name: "_to", type: "address" },
      { internalType: "uint256", name: "_value", type: "uint256" },
    ],
    name: "transfer",
    outputs: [{ internalType: "bool", name: "", type: "bool" }],
    stateMutability: "nonpayable",
    type: "function",
  },
];

describe("estimateEnergy", () => {
  it("does not add the penalty a second time, because energy_used already includes it", async () => {
    // Answer of a mainnet node for a USDT transfer to an address that holds USDT.
    const triggerConstantContract = vi.fn().mockResolvedValue({
      result: { result: true },
      energy_used: 64285,
      energy_penalty: 49635,
    });
    vi.mocked(getTronWeb).mockReturnValue({
      transactionBuilder: { triggerConstantContract },
    } as any);

    const energy = await estimateEnergy({
      address: "TR7NHqjeKQxGTCi8q8ZY4pL8otSzgjLj6t",
      functionName: "transfer",
      args: ["TNXoiAJ3dct8Fjg4M9fkLFh9S2v9TXc32G", "1000000"],
      abi: TRANSFER_ABI,
      ownerAddress: "TV6MuMXfmLbBqPZvBHdwFsDnQeVfnmiuSi",
    });

    expect(energy).toEqual({ energyUsed: 64285, energyPenalty: 49635, totalEnergy: 64285 });
  });
});
