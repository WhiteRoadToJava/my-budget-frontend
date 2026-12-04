import { useCategories } from "./useCategories";
import { categoryLabel, debtCategory, DEBT_CATEGORY } from "../utils/categories/categories";
import i18n from "../configuration/i18n";

// the name shown for a group: the category with its emoji, debts, or transfer fees
// (report groups: see groupKeyOf in utils/reports/report.js)
export const useGroupName = () => {
  const { find } = useCategories();
  return (group) => {
    if (group.key === "fees") return i18n.t("report.fees");
    if (group.key === DEBT_CATEGORY) return categoryLabel(debtCategory);
    const category = find(group.sample.category, group.sample.type);
    return category ? `${category.emoji ?? ""} ${categoryLabel(category)}`.trim() : i18n.t("report.noCategory");
  };
};