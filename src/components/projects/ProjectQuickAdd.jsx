import React from "react";
import CreateIncome from "../incomes/CreateIncome";
import CreateExpense from "../expenses/CreateExpense";
import { isArchived } from "../../utils/accounts/accountList";

// "+ Expense" / "+ Income" on a project's page: the usual form, with this project chosen
// and an account field at its top (the open accounts). kind: "expense" | "incomse"
const ProjectQuickAdd = ({ kind, projectId, accounts = [], onClose }) => {
  const Form = kind === "incomse" ? CreateIncome : CreateExpense;
  return (
    <Form isOpen isClose={onClose} accounts={accounts.filter((a) => !isArchived(a))} initialData={{ projectId }} />
  );
};

export default ProjectQuickAdd;
