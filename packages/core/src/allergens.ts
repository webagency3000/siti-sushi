/** The 14 allergens of EU Regulation 1169/2011, Annex II. */
export const ALLERGENS = [
  { id: 1, key: "glutine", label: "Cereali contenenti glutine" },
  { id: 2, key: "crostacei", label: "Crostacei" },
  { id: 3, key: "uova", label: "Uova" },
  { id: 4, key: "pesce", label: "Pesce" },
  { id: 5, key: "arachidi", label: "Arachidi" },
  { id: 6, key: "soia", label: "Soia" },
  { id: 7, key: "latte", label: "Latte" },
  { id: 8, key: "frutta_guscio", label: "Frutta a guscio" },
  { id: 9, key: "sedano", label: "Sedano" },
  { id: 10, key: "senape", label: "Senape" },
  { id: 11, key: "sesamo", label: "Semi di sesamo" },
  { id: 12, key: "solfiti", label: "Anidride solforosa e solfiti" },
  { id: 13, key: "lupini", label: "Lupini" },
  { id: 14, key: "molluschi", label: "Molluschi" },
] as const;

export type AllergenId = (typeof ALLERGENS)[number]["id"];

export function allergenLabel(id: number): string {
  return ALLERGENS.find((a) => a.id === id)?.label ?? `Allergene ${id}`;
}
