import React, { useState } from "react";
import Modal from "../modals/Modal";
import CreateIncome from "../incomes/CreateIncome";
import CreateExpense from "../expenses/CreateExpense";
import { isArchived } from "../../utils/accounts/accountList";
import formStyles from "../../styles/components/debts/debtForm.module.scss";
import styles from "../../styles/pages/projects/projects.module.scss";
import i18n from "../../configuration/i18n";

// "+ Expense" / "+ Income" on a project's page: the user picks the account the money
// came from or went to, then the usual form opens with this project already chosen.
// kind: "expense" | "incomse"
const ProjectQuickAdd = ({ kind, projectId, accounts = [], onClose }) => {
  const [account, setAccount] = useState(null);
  const open = accounts.filter((a) => !isArchived(a));

  if (account) {
    const Form = kind === "incomse" ? CreateIncome : CreateExpense;
    return <Form isOpen isClose={onClose} account={account} initialData={{ projectId }} />;
  }

  return (
    <Modal isOpen onClose={onClose}>
      <div className={formStyles.formContainer}>
        <h2 className={formStyles.title}>
          {i18n.t(kind === "incomse" ? "projects.addIncome" : "projects.addExpense")}
        </h2>
        <p className={formStyles.hint}>
          {i18n.t(kind === "incomse" ? "projects.chooseAccountIn" : "projects.chooseAccountOut")}
        </p>
        {open.length === 0 ? (
          <p className={formStyles.hint}>{i18n.t("projects.noAccounts")}</p>
        ) : (
          <ul className={styles.accountList}>
            {open.map((a) => (
              <li key={a.id}>
                <button type="button" className={styles.accountChoice} onClick={() => setAccount(a)}>
                  {a.name}
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </Modal>
  );
};

export default ProjectQuickAdd;
