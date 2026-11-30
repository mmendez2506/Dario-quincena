export type Detail = { id?: string; name: string; amount: number };

export type Category = {
  id: string;
  icon: string;
  name: string;
  budget: number;
  color: string;
  kind: "expense" | "saving" | "fund" | string;
  sortOrder: number;
  details: Detail[];
  spent: number;
};

export type Movement = {
  id: string;
  title: string;
  amount: number;
  categoryId: string;
  subcategoryId: string | null;
  periodId: string | null;
  occurredAt: string;
};

export type Period = { id: string; startsOn: string; endsOn: string; income: number };

export type Settings = {
  displayName: string;
  savingsGoal: number;
  savingsGoalLabel: string;
  savingsGoalDate: string | null;
  /** Total ahorrado: lo escribe y ajusta la usuaria a mano. */
  savingsBalance: number;
  payDay1: number;
  payDay2: number;
};


export type MovementInput = { amount: number; categoryId: string; subcategoryId: string | null; description: string; date: string };
export type NewCategoryInput = { name: string; icon: string; budget: number; subcategory: string };

export const DEFAULT_SETTINGS: Settings = {
  displayName: "",
  savingsGoal: 0,
  savingsGoalLabel: "Mi meta de ahorro",
  savingsGoalDate: null,
  savingsBalance: 0,
  payDay1: 15,
  payDay2: 30,
};
