import React, { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import Button from "../../components/btns/Button";
import { getAccounts } from "../../api/accountService";
import { checkImport, getImports, importRows, undoImport } from "../../api/importService";
import { useCategories } from "../../hooks/useCategories";
import { categoryLabel } from "../../utils/categories/categories";
import { isArchived } from "../../utils/accounts/accountList";
import { typeLabelKey } from "../../utils/transactionTypes";
import { FIELDS, guessColumns, missingColumns } from "../../utils/import/columns";
import { decodeText, parseCsv } from "../../utils/import/csv";
import { MAX_ROWS, distinctValues, matchByName, readRows, toImportRows } from "../../utils/import/rows";
import { cellText } from "../../utils/import/values";
import styles from "../../styles/components/admin/admin.module.scss";
import sheet from "../../styles/components/forms/formSheet.module.scss";
import i18n from "../../configuration/i18n";

const SHOWN_ROWS = 100;
const SKIPPED = new Set(["NOT_IMPORTED", "CANCELLED"]);
const categoryTypeOf = (type) => (type === "incomse" ? "INCOME" : "EXPENSE");
const day = (date) => (date ? cellText(new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()))) : "");

// the file as a table: [header, ...rows], and the decimal sign it probably uses
const readFile = async (file) => {
  if (/\.xlsx$/i.test(file.name)) {
    const { readSheet } = await import("read-excel-file/browser");
    const table = (await readSheet(file)).filter((row) => row.some((c) => cellText(c) !== ""));
    return { table, decimal: "." };
  }
  if (/\.(csv|txt)$/i.test(file.name)) {
    const { rows, separator } = parseCsv(decodeText(await file.arrayBuffer(), i18n.language));
    return { table: rows, decimal: separator === ";" ? "," : "." };
  }
  return null;
};

// Import incomes and expenses from a CSV or Excel file: choose the file, match its columns,
// accounts and categories, check for rows already there, import, and undo a whole import later.
const ImportPage = () => {
  const queryClient = useQueryClient();
  const { data: accountsData } = useQuery({ queryKey: ["accounts"], queryFn: getAccounts });
  // the server answers { accounts: [...] }; archived accounts take no new rows
  const accounts = useMemo(
    () => (accountsData?.accounts ?? []).filter((account) => !isArchived(account)),
    [accountsData],
  );
  const { categories } = useCategories();
  const history = useQuery({ queryKey: ["imports"], queryFn: getImports });

  const [file, setFile] = useState(null); // { name, table, decimal }
  const [fileError, setFileError] = useState(null); // [key, values]
  const [mapping, setMapping] = useState({});
  const [accountChoice, setAccountChoice] = useState({});
  const [categoryChoice, setCategoryChoice] = useState({});
  const [checked, setChecked] = useState(null); // { signature, duplicates: Set of send indexes }
  const [withDuplicates, setWithDuplicates] = useState(false);
  const [serverError, setServerError] = useState(null); // { key, rows: [{ line, code }] }
  const [result, setResult] = useState(null);
  const [confirmUndo, setConfirmUndo] = useState(null);

  const clearChecks = () => {
    setChecked(null);
    setServerError(null);
  };

  const chooseFile = async (event) => {
    const chosen = event.target.files?.[0];
    event.target.value = "";
    if (!chosen) return;
    setFile(null);
    setFileError(null);
    setResult(null);
    setAccountChoice({});
    setCategoryChoice({});
    clearChecks();
    try {
      const read = await readFile(chosen);
      if (!read) return setFileError(["importFile.errors.fileType"]);
      if (read.table.length < 2) return setFileError(["importFile.errors.empty"]);
      if (read.table.length - 1 > MAX_ROWS) return setFileError(["importFile.errors.tooMany", { max: MAX_ROWS }]);
      setFile({ name: chosen.name, ...read });
      setMapping(guessColumns(read.table[0].map(cellText)));
    } catch (err) {
      console.error("Error reading the import file: ", err);
      setFileError(["importFile.errors.unreadable"]);
    }
  };

  const header = useMemo(() => (file ? file.table[0].map(cellText) : []), [file]);
  const missing = missingColumns(mapping);
  const rows = useMemo(
    () => (file && missingColumns(mapping).length === 0 ? readRows(file.table, mapping, { decimal: file.decimal }) : []),
    [file, mapping],
  );

  // accounts: one per name in the account column, or one for every row when there is none
  const accountNames = mapping.account === undefined ? [""] : distinctValues(rows, "account");
  const accountIdFor = (name) =>
    accountChoice[name] ?? (name ? matchByName(accounts, name)?.id : accounts[0]?.id) ?? "";
  const categoriesOf = (type) => categories.filter((c) => c.type === categoryTypeOf(type) && !c.hidden);
  const categoryPairs = [...new Set(rows
    .filter((r) => r.problem === null && r.category)
    .map((r) => `${r.type}|${r.category}`))];
  const categoryKeyFor = (type, name) => {
    if (!name) return "";
    const chosen = categoryChoice[`${type}|${name}`];
    if (chosen !== undefined) return chosen;
    return matchByName(categoriesOf(type), name, categoryLabel)?.key
      ?? categoriesOf(type).find((c) => c.key === name)?.key ?? "";
  };

  const prepared = toImportRows(rows, {
    accountFor: (name) => accounts.find((a) => a.id === accountIdFor(mapping.account === undefined ? "" : name)),
    categoryFor: categoryKeyFor,
  });
  const signature = JSON.stringify(prepared.send);
  const duplicates = checked?.signature === signature ? checked.duplicates : null;
  const toSend = duplicates && !withDuplicates
    ? prepared.send.filter((_, i) => !duplicates.has(i))
    : prepared.send;
  const counts = {
    ready: prepared.rows.filter((r) => r.problem === null && !duplicates?.has(r.index)).length,
    duplicates: duplicates?.size ?? 0,
    skipped: prepared.rows.filter((r) => SKIPPED.has(r.problem)).length,
    errors: prepared.rows.filter((r) => r.problem && !SKIPPED.has(r.problem)).length,
  };

  const check = useMutation({
    mutationFn: () => checkImport(file.name, prepared.send),
    onSuccess: (data) => setChecked({ signature, duplicates: new Set(data?.duplicates ?? []) }),
    onError: () => setServerError({ key: "importFile.errors.network", rows: [] }),
  });

  const save = useMutation({
    mutationFn: () => importRows(file.name, toSend),
    onSuccess: (batch) => {
      setResult(batch);
      setFile(null);
      clearChecks();
      queryClient.invalidateQueries();
    },
    onError: (error) => {
      const { status, data } = error?.response ?? {};
      if (status === 400 && data?.code === "IMPORT_INVALID") {
        const lines = prepared.rows.filter((r) => r.request && (withDuplicates || !duplicates?.has(r.index)));
        setServerError({
          key: "importFile.errors.server",
          rows: (data.errors ?? []).map((e) => ({ line: lines[e.row]?.line, code: e.code })),
        });
      } else if (status === 429) {
        setServerError({ key: data?.code === "IMPORT_LIMIT" ? "importFile.errors.limit" : "importFile.errors.rateLimited", rows: [] });
      } else if (status === 413) {
        setServerError({ key: "importFile.errors.tooLarge", rows: [] });
      } else {
        setServerError({ key: "importFile.errors.network", rows: [] });
      }
    },
  });

  const undo = useMutation({
    mutationFn: (id) => undoImport(id),
    onSuccess: () => {
      setConfirmUndo(null);
      queryClient.invalidateQueries();
    },
  });

  const statusText = (row) => {
    if (row.problem) return i18n.t(`importFile.status.${row.problem}`, { currency: row.currency });
    if (duplicates?.has(row.index)) return i18n.t("importFile.status.duplicate");
    return i18n.t("importFile.status.ready");
  };

  return (
    <div className={styles.page}>
      <Link to="/user/settings" className={styles.back}>{i18n.t("importFile.back")}</Link>
      <h2 className={styles.title}>{i18n.t("importFile.title")}</h2>

      {result && (
        <section className={styles.card} role="status">
          <h3 className={styles.cardTitle}>{i18n.t("importFile.done.title")}</h3>
          <p className={styles.muted} style={{ margin: 0 }}>
            {i18n.t("importFile.done.text", { incomes: result.incomes, expenses: result.expenses })}
          </p>
        </section>
      )}

      <section className={styles.card} aria-labelledby="import-file">
        <h3 id="import-file" className={styles.cardTitle}>{i18n.t("importFile.file.title")}</h3>
        <p className={styles.muted} style={{ margin: 0 }}>{i18n.t("importFile.file.hint", { max: MAX_ROWS })}</p>
        <div className={sheet.field}>
          <input
            type="file"
            accept=".csv,.txt,.xlsx,text/csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
            onChange={chooseFile}
            aria-label={i18n.t("importFile.file.choose")}
          />
        </div>
        {fileError && <p className={sheet.error} role="alert">{i18n.t(fileError[0], fileError[1])}</p>}
        {file && (
          <p className={styles.muted} style={{ margin: 0 }}>
            {i18n.t("importFile.file.read", { name: file.name, count: file.table.length - 1 })}
          </p>
        )}
      </section>

      {file && (
        <section className={styles.card} aria-labelledby="import-columns">
          <h3 id="import-columns" className={styles.cardTitle}>{i18n.t("importFile.columns.title")}</h3>
          <p className={styles.muted} style={{ margin: 0 }}>{i18n.t("importFile.columns.hint")}</p>
          <div className={styles.formGrid}>
            {FIELDS.map((field) => (
              <label key={field} className={sheet.field}>
                <span className={sheet.label}>{i18n.t(`importFile.columns.${field}`)}</span>
                <select
                  className={styles.select}
                  value={mapping[field] ?? ""}
                  onChange={(e) => {
                    const value = e.target.value;
                    setMapping((prev) => {
                      const next = { ...prev };
                      if (value === "") delete next[field];
                      else next[field] = Number(value);
                      return next;
                    });
                    clearChecks();
                  }}
                >
                  <option value="">{i18n.t("importFile.columns.none")}</option>
                  {header.map((name, i) => (
                    <option key={i} value={i}>{name || i18n.t("importFile.columns.unnamed", { n: i + 1 })}</option>
                  ))}
                </select>
              </label>
            ))}
          </div>
          {missing.length > 0 && (
            <p className={sheet.error} role="alert">
              {i18n.t("importFile.columns.missing", {
                fields: missing.map((f) => i18n.t(`importFile.columns.${f}`)).join("، "),
              })}
            </p>
          )}
        </section>
      )}

      {file && missing.length === 0 && (
        <section className={styles.card} aria-labelledby="import-match">
          <h3 id="import-match" className={styles.cardTitle}>{i18n.t("importFile.match.title")}</h3>
          <div className={styles.formGrid}>
            {accountNames.map((name) => (
              <label key={`a-${name}`} className={sheet.field}>
                <span className={sheet.label}>
                  {name ? i18n.t("importFile.match.accountFor", { name }) : i18n.t("importFile.match.allRows")}
                </span>
                <select
                  className={styles.select}
                  value={accountIdFor(name)}
                  onChange={(e) => {
                    setAccountChoice((prev) => ({ ...prev, [name]: e.target.value }));
                    clearChecks();
                  }}
                >
                  <option value="">{i18n.t("importFile.match.chooseAccount")}</option>
                  {accounts.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
                </select>
              </label>
            ))}
            {categoryPairs.map((pair) => {
              const [type, name] = pair.split(/\|(.*)/s);
              return (
                <label key={`c-${pair}`} className={sheet.field}>
                  <span className={sheet.label}>
                    {i18n.t("importFile.match.categoryFor", { name, type: i18n.t(typeLabelKey(type)) })}
                  </span>
                  <select
                    className={styles.select}
                    value={categoryKeyFor(type, name)}
                    onChange={(e) => {
                      setCategoryChoice((prev) => ({ ...prev, [pair]: e.target.value }));
                      clearChecks();
                    }}
                  >
                    <option value="">{i18n.t("importFile.match.noCategory")}</option>
                    {categoriesOf(type).map((c) => (
                      <option key={c.key} value={c.key}>{`${c.emoji ?? ""} ${categoryLabel(c)}`}</option>
                    ))}
                  </select>
                </label>
              );
            })}
          </div>
        </section>
      )}

      {file && missing.length === 0 && (
        <section className={styles.card} aria-labelledby="import-preview">
          <h3 id="import-preview" className={styles.cardTitle}>{i18n.t("importFile.preview.title")}</h3>
          <div className={styles.actions}>
            <span className={styles.badge}>{i18n.t("importFile.preview.ready", { count: counts.ready })}</span>
            {duplicates && (
              <span className={styles.badge}>{i18n.t("importFile.preview.duplicates", { count: counts.duplicates })}</span>
            )}
            {counts.skipped > 0 && (
              <span className={styles.badge}>{i18n.t("importFile.preview.skipped", { count: counts.skipped })}</span>
            )}
            {counts.errors > 0 && (
              <span className={styles.badge}>{i18n.t("importFile.preview.errors", { count: counts.errors })}</span>
            )}
          </div>
          {counts.errors > 0 && <p className={styles.muted} style={{ margin: 0 }}>{i18n.t("importFile.preview.errorsHint")}</p>}

          <div className={styles.tableWrapper}>
            <table className={styles.table}>
              <thead>
                <tr>
                  <th>{i18n.t("importFile.preview.line")}</th>
                  <th>{i18n.t("importFile.columns.date")}</th>
                  <th>{i18n.t("importFile.preview.type")}</th>
                  <th>{i18n.t("importFile.columns.account")}</th>
                  <th>{i18n.t("importFile.preview.amount")}</th>
                  <th>{i18n.t("importFile.columns.category")}</th>
                  <th>{i18n.t("importFile.columns.description")}</th>
                  <th>{i18n.t("importFile.preview.status")}</th>
                </tr>
              </thead>
              <tbody>
                {prepared.rows.slice(0, SHOWN_ROWS).map((row) => (
                  <tr key={row.line}>
                    <td>{row.line}</td>
                    <td>{day(row.date)}</td>
                    <td>{row.type ? i18n.t(typeLabelKey(row.type)) : ""}</td>
                    <td>{row.accountName ?? row.account}</td>
                    <td dir="ltr">{row.amount !== null ? `${row.amount} ${row.currency}` : ""}</td>
                    <td>{row.request?.category
                      ? categoryLabel(categoriesOf(row.type).find((c) => c.key === row.request.category))
                      : row.category}</td>
                    <td>{row.description}</td>
                    <td>{statusText(row)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {prepared.rows.length > SHOWN_ROWS && (
            <p className={styles.muted} style={{ margin: 0 }}>
              {i18n.t("importFile.preview.shown", { count: SHOWN_ROWS, total: prepared.rows.length })}
            </p>
          )}

          {duplicates && duplicates.size > 0 && (
            <label className={sheet.field} style={{ flexDirection: "row", gap: "0.5rem", alignItems: "center" }}>
              <input type="checkbox" checked={withDuplicates} onChange={(e) => setWithDuplicates(e.target.checked)} />
              <span>{i18n.t("importFile.preview.withDuplicates")}</span>
            </label>
          )}

          {serverError && (
            <div className={sheet.error} role="alert">
              <p style={{ margin: 0 }}>{i18n.t(serverError.key)}</p>
              {serverError.rows.length > 0 && (
                <ul>
                  {serverError.rows.slice(0, 20).map((e, i) => (
                    <li key={i}>{i18n.t("importFile.errors.rowLine", {
                      line: e.line ?? "?",
                      problem: i18n.t(`importFile.status.${e.code}`, { currency: "" }),
                    })}</li>
                  ))}
                </ul>
              )}
            </div>
          )}

          <div className={styles.actions}>
            {!duplicates ? (
              <Button
                variant="primary"
                text={check.isPending ? i18n.t("importFile.preview.checking") : i18n.t("importFile.preview.check")}
                disabled={check.isPending || prepared.send.length === 0}
                onClick={() => check.mutate()}
              />
            ) : (
              <Button
                variant="primary"
                text={save.isPending
                  ? i18n.t("importFile.preview.importing")
                  : i18n.t("importFile.preview.import", { count: toSend.length })}
                disabled={save.isPending || toSend.length === 0}
                onClick={() => save.mutate()}
              />
            )}
          </div>
        </section>
      )}

      <section className={styles.card} aria-labelledby="import-history">
        <h3 id="import-history" className={styles.cardTitle}>{i18n.t("importFile.history.title")}</h3>
        {history.isError && <p className={sheet.error} role="alert">{i18n.t("importFile.history.loadError")}</p>}
        {history.data?.length === 0 && <p className={styles.muted} style={{ margin: 0 }}>{i18n.t("importFile.history.empty")}</p>}
        {undo.isError && <p className={sheet.error} role="alert">{i18n.t("importFile.errors.undo")}</p>}
        {(history.data ?? []).map((batch) => {
          const total = batch.incomes + batch.expenses;
          return (
            <div key={batch.id} className={styles.cardHeader}>
              <div>
                <strong>{batch.fileName || i18n.t("importFile.history.noName")}</strong>
                <p className={styles.muted} style={{ margin: 0 }}>
                  {`${cellText(batch.createdAt).replace("T", " ").slice(0, 16)} · `}
                  {i18n.t("importFile.history.rows", { incomes: batch.incomes, expenses: batch.expenses })}
                  {batch.undoneAt && ` · ${i18n.t("importFile.history.undone")}`}
                </p>
              </div>
              {!batch.undoneAt && (confirmUndo === batch.id ? (
                <div className={styles.actions}>
                  <span>{i18n.t("importFile.history.confirm", { count: total })}</span>
                  <Button variant="delete" text={i18n.t("importFile.history.yes")}
                    disabled={undo.isPending} onClick={() => undo.mutate(batch.id)} />
                  <Button variant="cancel" text={i18n.t("buttons.cancel")} onClick={() => setConfirmUndo(null)} />
                </div>
              ) : (
                <Button variant="cancel" text={i18n.t("importFile.history.undo")} onClick={() => setConfirmUndo(batch.id)} />
              ))}
            </div>
          );
        })}
      </section>
    </div>
  );
};

export default ImportPage;
