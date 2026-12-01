import React from "react";
import SearchableDropDown from "../elements/SearchableDropDown.jsx";
import i18n from "../../configuration/i18n";

// The account field of the income and expense forms, shown only when the form is opened
// without an account (from a project's page). The list is searchable by name.
const AccountField = ({ label, accounts = [], value, onChange }) => (
  <SearchableDropDown
    label={label}
    placeholder={i18n.t("placeholder.chooseAccount")}
    list={accounts.map((a) => a.name)}
    name="account"
    value={value?.name ?? ""}
    onChange={(e) => onChange(accounts.find((a) => a.name === e.target.value) ?? null)}
    searchPlaceholder={i18n.t("dropDown.searchAccount")}
  />
);

export default AccountField;
