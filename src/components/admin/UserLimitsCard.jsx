import React, { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { getUserLimits, updateUserLimits } from "../../api/admin/adminService";
import { formToRequest, LIMIT_KEYS, limitsToForm, MAX_LIMIT } from "../../utils/admin/limits";
import Button from "../btns/Button";
import styles from "../../styles/components/admin/admin.module.scss";
import i18n from "../../configuration/i18n";

// The form, filled once from the server's limits (after a save it already holds them)
const LimitsForm = ({ userId, data }) => {
  const queryClient = useQueryClient();
  const [form, setForm] = useState(() => limitsToForm(data.own));
  const [wrong, setWrong] = useState([]);
  const [saved, setSaved] = useState(false);

  const save = useMutation({
    mutationFn: (request) => updateUserLimits(userId, request),
    onSuccess: (limits) => {
      queryClient.setQueryData(["admin", "limits", userId], limits);
      queryClient.invalidateQueries({ queryKey: ["admin", "usage"] });
      setSaved(true);
    },
  });

  const submit = (e) => {
    e.preventDefault();
    setSaved(false);
    const { request, errors } = formToRequest(form);
    setWrong(errors);
    if (errors.length === 0) save.mutate(request);
  };

  const numbers = new Intl.NumberFormat(i18n.language);

  return (
    <form onSubmit={submit} noValidate>
      <div className={styles.tableWrapper}>
        <table className={styles.table} style={{ minWidth: 0 }}>
          <thead>
            <tr>
              <th scope="col">{i18n.t("admin.limits.what")}</th>
              <th scope="col">{i18n.t("admin.limits.used")}</th>
              <th scope="col">{i18n.t("admin.limits.own")}</th>
            </tr>
          </thead>
          <tbody>
            {LIMIT_KEYS.map((k) => {
              const used = data.used?.[k];
              const full = used != null && used >= data.max?.[k];
              return (
                <tr key={k}>
                  <th scope="row">{i18n.t(`admin.limits.keys.${k}`)}</th>
                  <td>
                    {used == null ? "—" : numbers.format(used)}
                    {full && <span title={i18n.t("admin.limits.full")}> ⚠</span>}
                  </td>
                  <td>
                    <input
                      className={styles.select}
                      type="text"
                      inputMode="numeric"
                      value={form[k]}
                      // the default shows in the empty field
                      placeholder={String(data.defaults?.[k] ?? "")}
                      aria-label={i18n.t(`admin.limits.keys.${k}`)}
                      aria-invalid={wrong.includes(k)}
                      onChange={(e) => setForm({ ...form, [k]: e.target.value })}
                      style={{ color: "var(--color-error)" }}
                    />
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {wrong.length > 0 && (
        <p className={styles.muted} role="alert" style={{ color: "#ff6b6b" }}>
          {i18n.t("admin.limits.wrong", { max: numbers.format(MAX_LIMIT) })}
        </p>
      )}
      {save.isError && <p className={styles.muted} role="alert">{i18n.t("admin.limits.saveError")}</p>}
      {saved && <p className={styles.muted} role="status">{i18n.t("admin.limits.saved")}</p>}

      <div className={styles.actions}>
        <Button type="submit" text={i18n.t("admin.limits.save")} disabled={save.isPending} />
        <button type="button" className={styles.quick} onClick={() => setForm(limitsToForm())}>
          {i18n.t("admin.limits.reset")}
        </button>
      </div>
    </form>
  );
};

// The user's limits: what they have, everyone's default, and the admin's own value for this user.
// An empty field is the default; a user with 83 accounts needs a value above 83 to add one more.
const UserLimitsCard = ({ userId }) => {
  const { data, isLoading, isError } = useQuery({
    queryKey: ["admin", "limits", userId],
    queryFn: () => getUserLimits(userId),
  });

  return (
    <section className={styles.card} aria-labelledby="admin-limits">
      <h3 id="admin-limits" className={styles.cardTitle}>{i18n.t("admin.limits.title")}</h3>
      <p className={styles.muted} style={{ margin: 0 }}>{i18n.t("admin.limits.hint")}</p>
      {isLoading ? (
        <p className={styles.muted}>{i18n.t("messages.loading")}</p>
      ) : isError || !data ? (
        <p className={styles.muted}>{i18n.t("admin.loadError")}</p>
      ) : (
        <LimitsForm key={userId} userId={userId} data={data} />
      )}
    </section>
  );
};

export default UserLimitsCard;