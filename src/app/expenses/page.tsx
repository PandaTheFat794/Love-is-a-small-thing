import type { Metadata } from "next";
import { ExpensesPreview } from "@/components/expenses/expenses-preview";

export const metadata: Metadata = {
  title: "Quản lý chi tiêu",
};

export default function ExpensesPage() {
  return <ExpensesPreview />;
}
