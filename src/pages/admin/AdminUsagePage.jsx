import React, { useState } from "react";
import { Link } from "react-router-dom";
import { useQuery, keepPreviousData } from "@tanstack/react-query";
import { getTopUsage } from "../../api/admin/adminService";
import { isNearLimit, USAGE_COLUMNS, USAGE_LIMITS } from "../../utils/admin/usage";
import styles from "../../styles/components/admin/admin.module.scss";
import page from "../../styles/pages/admin/adminUsage.module.scss";
import i18n from "../../configuration/i18n";

const SIZES = [20, 50, 100];

// The users with the most records: one who fills the database shows at the top.
// Disabling or deleting is done on the user's page.
const AdminUsagePage = () => {
    const [size, setSize] = useState(20);
    const { data, isLoading, isError } = useQuery({
        queryKey: ["admin", "usage", size],
        queryFn: () => getTopUsage(size),
        placeholderData: keepPreviousData,
    });
    const numbers = new Intl.NumberFormat(i18n.language);

    return (
        <div className={styles.page}>
            <h2 className={styles.title}>{i18n.t("admin.usage.title")}</h2>
            <p className={styles.muted}>{i18n.t("admin.usage.hint")}</p>

            <div className={styles.search}>
                <label className={`${styles.muted} ${page.size}`}>
                    {i18n.t("admin.usage.show")}
                    <select className={styles.select} value={size} onChange={(e) => setSize(Number(e.target.value))}>
                        {SIZES.map((n) => <option key={n} value={n}>{n}</option>)}
                    </select>
                </label>
            </div>

            {isLoading ? (
                <p className={styles.muted}>{i18n.t("messages.loading")}</p>
            ) : isError ? (
                <p className={styles.muted}>{i18n.t("admin.loadError")}</p>
            ) : data.length === 0 ? (
                <p className={styles.muted}>{i18n.t("admin.noUsers")}</p>
            ) : (
                <div className={styles.tableWrapper}>
                    <table className={styles.table}>
                        <thead>
                            <tr>
                                <th scope="col">{i18n.t("admin.usage.user")}</th>
                                {USAGE_COLUMNS.map((c) => <th key={c} scope="col">{i18n.t(`admin.usage.${c}`)}</th>)}
                            </tr>
                        </thead>
                        <tbody>
                            {data.map((u) => (
                                <tr key={u.userId}>
                                    <td>
                                        <span className={styles.userName}>
                                            <Link className={page.userLink} to={`/admin/users/${u.userId}`}>
                                                <strong>{u.name || u.username}</strong>
                                            </Link>
                                            {u.name && <span className={styles.muted}>{u.username}</span>}
                                        </span>
                                        {!u.enabled && (
                                            <span className={styles.badge} data-status="EXPIRED">{i18n.t("admin.usage.disabled")}</span>
                                        )}
                                    </td>
                                    {USAGE_COLUMNS.map((c) => {
                                        const max = u.limits?.[c] ?? USAGE_LIMITS[c];
                                        const near = isNearLimit(c, u[c], max);
                                        return (
                                            <td key={c} className={near ? page.near : undefined}
                                                title={near ? i18n.t("admin.usage.nearLimit", { count: USAGE_LIMITS[c] }) : undefined}>
                                                {c === "total" ? <strong>{numbers.format(u[c])}</strong> : numbers.format(u[c])}
                                                {near && " ⚠"}
                                            </td>
                                        );
                                    })}
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            )}
        </div>
    );
};

export default AdminUsagePage;