import type { Metadata } from "next";
import { ExpensesWorkspace } from "@/components/expenses/expenses-workspace";

export const metadata: Metadata = {
  title: "Chi tiêu chung",
};

export default function ExpensesPage() {
  return <ExpensesWorkspace />;
}
