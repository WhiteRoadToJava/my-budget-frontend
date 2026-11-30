import React, { useEffect, useRef } from "react";
import DropDown from "../elements/DropDown";
import { useProjects } from "../../hooks/useProjects";
import { PARTNER_ROLES, roleForTransfer } from "../../utils/projects/partners";
import i18n from "../../configuration/i18n";

// The "Partner" field, under "Project" in the income, expense and transfer forms: shown only
// when the chosen project has partners.
// kind: "incomse" (the partner took this money), "expense" (he paid this cost) or "transfer"
// (with the role: he puts money in, or he is paid; guessed from his account when it is one
// of the transfer's accounts).
const PartnerPicker = ({ kind, projectId, value = "", onChange, role = "", onRoleChange,
  sourceAccountId, destinationAccountId }) => {
  const { projects } = useProjects();
  const partners = projects.find((p) => p.id === projectId)?.partners ?? [];
  const partner = partners.find((p) => p.id === value);

  // a partner chosen without a role: take it from the transfer's accounts
  // (the form's setter is kept in a ref, so a new function on each render runs nothing)
  const setRole = useRef(onRoleChange);
  useEffect(() => {
    setRole.current = onRoleChange;
  }, [onRoleChange]);
  useEffect(() => {
    if (kind !== "transfer" || !partner || role) return;
    const guessed = roleForTransfer(partner, sourceAccountId, destinationAccountId);
    if (guessed) setRole.current?.(guessed);
  }, [kind, partner, role, sourceAccountId, destinationAccountId]);

  if (!projectId || partners.length === 0) return null;
  const nameOf = (id) => (id ? partners.find((p) => p.id === id)?.name ?? "" : i18n.t("partners.nobody"));

  return (
    <>
      <DropDown
        label={i18n.t(`partners.field.${kind}`)}
        name="partnerId"
        list={["", ...partners.map((p) => p.id)]}
        value={nameOf(value)}
        placeholder={i18n.t("partners.nobody")}
        renderItem={nameOf}
        onChange={(e) => {
          onChange(e.target.value);
          if (kind === "transfer") onRoleChange?.("");
        }}
      />
      {kind === "transfer" && value && (
        <DropDown
          label={i18n.t("partners.role")}
          name="partnerRole"
          list={PARTNER_ROLES}
          value={role ? i18n.t(`partners.roles.${role}`) : ""}
          placeholder={i18n.t("partners.chooseRole")}
          renderItem={(r) => i18n.t(`partners.roles.${r}`)}
          onChange={(e) => onRoleChange?.(e.target.value)}
        />
      )}
    </>
  );
};

export default PartnerPicker;
