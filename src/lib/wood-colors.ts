import type { WoodColorId } from "./types";

export type WoodColorPreset = {
  id: WoodColorId;
  name: string;
  vars: {
    "--color-wood": string;
    "--color-woodDark": string;
    "--color-parchment": string;
    "--color-cream": string;
    "--color-shelfGold": string;
    "--color-cocoa": string;
  };
};

export const WOOD_COLORS: Record<WoodColorId, WoodColorPreset> = {
  oak: {
    id: "oak",
    name: "Warm Oak",
    vars: {
      "--color-wood": "#8a5a3b",
      "--color-woodDark": "#5c3a22",
      "--color-parchment": "#fff4e0",
      "--color-cream": "#fff8ec",
      "--color-shelfGold": "#d9bd8a",
      "--color-cocoa": "#4a2e1a",
    },
  },
  walnut: {
    id: "walnut",
    name: "Dark Walnut",
    vars: {
      "--color-wood": "#5b3a24",
      "--color-woodDark": "#2f1e12",
      "--color-parchment": "#f5ead3",
      "--color-cream": "#f9f0df",
      "--color-shelfGold": "#b8996a",
      "--color-cocoa": "#2b180b",
    },
  },
  ashwood: {
    id: "ashwood",
    name: "Ashwood",
    vars: {
      "--color-wood": "#9a8e7d",
      "--color-woodDark": "#6e6558",
      "--color-parchment": "#f4f0e6",
      "--color-cream": "#faf7ee",
      "--color-shelfGold": "#c9b998",
      "--color-cocoa": "#3b3628",
    },
  },
  cherry: {
    id: "cherry",
    name: "Cherry",
    vars: {
      "--color-wood": "#8a3a2a",
      "--color-woodDark": "#5a1f15",
      "--color-parchment": "#fce8d8",
      "--color-cream": "#fff2e6",
      "--color-shelfGold": "#d9a077",
      "--color-cocoa": "#401407",
    },
  },
  ebony: {
    id: "ebony",
    name: "Ebony",
    vars: {
      "--color-wood": "#2b2420",
      "--color-woodDark": "#100c0a",
      "--color-parchment": "#e8e2d4",
      "--color-cream": "#f2ede0",
      "--color-shelfGold": "#8a7754",
      "--color-cocoa": "#0a0706",
    },
  },
  driftwood: {
    id: "driftwood",
    name: "Weathered Driftwood",
    vars: {
      "--color-wood": "#8a8578",
      "--color-woodDark": "#575347",
      "--color-parchment": "#eef0ea",
      "--color-cream": "#f7f8f3",
      "--color-shelfGold": "#b9b09a",
      "--color-cocoa": "#2e2c25",
    },
  },
  painted_white: {
    id: "painted_white",
    name: "Painted White",
    vars: {
      "--color-wood": "#ece6d8",
      "--color-woodDark": "#c9c2b0",
      "--color-parchment": "#fffdf6",
      "--color-cream": "#ffffff",
      "--color-shelfGold": "#d9c89d",
      "--color-cocoa": "#3b3728",
    },
  },
  moss: {
    id: "moss",
    name: "Moss Green",
    vars: {
      "--color-wood": "#4a6a3a",
      "--color-woodDark": "#2a401f",
      "--color-parchment": "#f3efde",
      "--color-cream": "#faf8e8",
      "--color-shelfGold": "#b8b077",
      "--color-cocoa": "#1f2a12",
    },
  },
};

export function getWoodColor(id: WoodColorId): WoodColorPreset {
  return WOOD_COLORS[id] ?? WOOD_COLORS.oak;
}

export function woodColorToStyle(
  id: WoodColorId,
): Record<string, string> {
  return getWoodColor(id).vars as unknown as Record<string, string>;
}
