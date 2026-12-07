import type { InterfaceFamily } from "../utils/contract-interface-check";

export const INTERFACE_PLACEHOLDER: Record<InterfaceFamily, string> = {
  solana:
    '{\n  "name": "my_program",\n  "instructions": [ … ],\n  "events": [ … ]\n}',
  evm: '[\n  {\n    "type": "event",\n    "name": "Transfer",\n    "inputs": [ … ]\n  }\n]',
};

export const INTERFACE_INTRO: Record<InterfaceFamily, string> = {
  solana:
    "Paste the program's Anchor IDL. Solana has no ABI, so this is the only way to name a program's events and instructions.",
  evm: "Paste the contract ABI. Only needed when the contract isn't verified. Verified ones resolve automatically.",
};
