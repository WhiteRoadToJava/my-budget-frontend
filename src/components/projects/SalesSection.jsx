import React, { useCallback, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import Button from "../btns/Button";
import ClientsFormModal from "./ClientsFormModal";
import ItemsFormModal from "./ItemsFormModal";
import SaleFormModal from "./SaleFormModal";
import ClientStatement from "./ClientStatement";
import { LongListMore, LongListSearch } from "../elements/LongList";
import { useLongList } from "../../hooks/useLongList";
import { deleteSale, getSales, markClientReminded } from "../../api/projectService";
import { formatAmount } from "../../utils/currencies/amountFormat";
import { clientStatementRows, hasStock, round2, saleStatuses, saleTitle, unitName } from "../../utils/projects/sales";
import { clientReminderText, dueState, lastPayment, owedAmounts, reminderLink } from "../../utils/projects/reminders";
import overview from "../../styles/components/overview/overview.module.scss";
import styles from "../../styles/pages/projects/projects.module.scss";
import i18n from "../../configuration/i18n";

const day = (date) =>
  new Date(`${String(date).slice(0, 10)}T12:00:00`)
    .toLocaleDateString(i18n.language, { day: "numeric", month: "short", year: "numeric" });

// Sales of a project: the numbers (sales, paid, owed, profit counting what is owed), the
// clients and what each owes, what the project sells, and the sale lines.
// adding: the "+ Sale" form is open (the button is on the project page); onAddingDone closes it.
// part: "sales" (totals, clients, sale lines) or "items" (what is sold and the stock); both by default.
// Lists longer than 5 (clients, stock, items, sale lines) get a search box, the first 5 and "show all".
const byName = (x) => x.name;

const SalesSection = ({ project, accounts, transactions, closed, adding, onAddingDone, onMovements, part = "all" }) => {
  const showSales = part !== "items";
  const showItems = part !== "sales";
  const queryClient = useQueryClient();
  // { kind: "clients" | "items", id }: the client or item being added (id null) or edited
  const [editing, setEditing] = useState(null);
  const [sale, setSale] = useState(null);
  const [client, setClient] = useState(null);
  const [error, setError] = useState("");
  const clients = project.clients ?? [];
  const items = project.items ?? [];
  const totals = project.sales ?? [];
  // with stock: the profit counts only the cost of what was sold (stock on hand is no loss)
  const withStock = hasStock(project);
  const stock = (project.stock ?? []).filter((s) => s.trackStock || s.bought > 0);
  const t = (key, values) => i18n.t(key, values);

  const salesQuery = useQuery({ queryKey: ["sales", project.id], queryFn: () => getSales(project.id) });
  const sales = salesQuery.data ?? [];
  const statuses = saleStatuses(sales, transactions, project.id);
  const removal = useMutation({
    mutationFn: (id) => deleteSale(project.id, id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["sales", project.id] });
      queryClient.invalidateQueries({ queryKey: ["projects"] });
    },
    onError: () => setError(i18n.t("sales.errorSave")),
  });
  const askDelete = (line) => {
    setError("");
    if (window.confirm(i18n.t("sales.deleteConfirm"))) removal.mutate(line.id);
  };
  const clientName = (id) => clients.find((c) => c.id === id)?.name ?? "—";
  const clientList = useLongList(clients, byName);
  const stockList = useLongList(stock, byName);
  const itemList = useLongList(items, byName);
  const saleText = useCallback(
    (line) => `${(project.clients ?? []).find((c) => c.id === line.clientId)?.name ?? ""} ${
      saleTitle(line, project.items ?? [], (k, v) => i18n.t(k, v))}`,
    [project.clients, project.items],
  );
  const saleList = useLongList(sales, saleText);

  // WhatsApp opens with a short reminder; the server remembers the day it was sent
  const reminded = useMutation({
    mutationFn: (clientId) => markClientReminded(project.id, clientId),
    onSuccess: (saved) => {
      queryClient.setQueryData(["projects", project.id], saved);
      queryClient.invalidateQueries({ queryKey: ["projects"] });
    },
  });
  const remind = (c) => {
    const rows = clientStatementRows({ sales, transactions, projectId: project.id, clientId: c.id, items, t });
    const text = clientReminderText({
      client: c, projectName: project.name, payment: lastPayment(rows), money: formatAmount, day, t,
    });
    window.open(reminderLink(c.phone, text), "_blank", "noopener");
    reminded.mutate(c.id);
  };
  const DUE_CLASS = { late: overview.negative, today: overview.out, soon: overview.out };

  return (
    <section className={overview.card} aria-labelledby={`project-${part}`}>
      <div className={overview.cardHeader}>
        <h3 id={`project-${part}`} className={overview.cardTitle}>{i18n.t(part === "items" ? "sales.items" : "sales.title")}</h3>
        <div className={styles.actions}>
          {showSales && (
            <Button variant="secondary" disabled={closed} text={i18n.t("rowForm.addClient")}
              onClick={() => setEditing({ kind: "clients", id: null })} />
          )}
          {showItems && (
            <Button variant="secondary" disabled={closed} text={i18n.t("rowForm.addItem")}
              onClick={() => setEditing({ kind: "items", id: null })} />
          )}
        </div>
      </div>
      {error && <p className={overview.negative} role="alert">{error}</p>}

      {showSales && totals.length > 0 && (
        <div className={styles.totals}>
          {totals.map((s) => (
            <div key={s.currency} className={overview.month}>
              <div className={overview.stat}>
                <span className={overview.muted}>{i18n.t("sales.salesTotal")}</span>
                <span className={overview.statValue}>{formatAmount(s.sales, s.currency)}</span>
              </div>
              <div className={overview.stat}>
                <span className={overview.muted}>{i18n.t("sales.owed")}</span>
                <span className={`${overview.statValue} ${s.owed > 0 ? overview.out : ""}`}>{formatAmount(s.owed, s.currency)}</span>
              </div>
              {withStock ? (
                <div className={overview.stat}>
                  <span className={overview.muted}>{i18n.t("sales.stockProfit")}</span>
                  <span className={`${overview.statValue} ${s.profit < 0 ? overview.negative : overview.in}`}>
                    {formatAmount(s.profit, s.currency)}
                  </span>
                  <span className={styles.small}>
                    {i18n.t("sales.costOfSold")} {formatAmount(s.costOfSold, s.currency)} · {i18n.t("sales.runningCosts")}{" "}
                    {formatAmount(s.runningCosts, s.currency)}
                  </span>
                </div>
              ) : (
                <div className={overview.stat}>
                  <span className={overview.muted}>{i18n.t("sales.salesProfit")}</span>
                  <span className={`${overview.statValue} ${s.salesProfit < 0 ? overview.negative : overview.in}`}>
                    {formatAmount(s.salesProfit, s.currency)}
                  </span>
                </div>
              )}
            </div>
          ))}
          <p className={overview.muted}>{i18n.t(withStock ? "sales.stockRules" : "sales.salesRules")}</p>
        </div>
      )}

      {showSales && (clients.length === 0 ? (
        <p className={overview.muted}>{i18n.t("sales.noClients")}</p>
      ) : (
        <>
        <LongListSearch state={clientList} label={i18n.t("longList.searchClients")} />
        <div className={styles.tableWrap}>
          <table className={styles.partnersTable}>
            <thead>
              <tr>
                <th scope="col">{i18n.t("sales.clientColumn")}</th>
                <th scope="col">{i18n.t("sales.sold")}</th>
                <th scope="col">{i18n.t("sales.paid")}</th>
                <th scope="col">{i18n.t("sales.due")}</th>
                <th scope="col">{i18n.t("sales.dueDate")}</th>
              </tr>
            </thead>
            <tbody>
              {clientList.shown.flatMap((c) => {
                const amounts = c.amounts?.length ? c.amounts : [null];
                return amounts.map((a, i) => (
                  <tr key={`${c.id}-${a?.currency ?? "none"}`}>
                    {i === 0 && (
                      <th scope="row" rowSpan={amounts.length}>
                        <button type="button" className={styles.linkButton} onClick={() => setClient(c)}>{c.name}</button>
                        {!closed && (
                          <button type="button" className={`${styles.linkButton} ${styles.smallBlock}`}
                            onClick={() => setEditing({ kind: "clients", id: c.id })}>
                            {i18n.t("buttons.edit")}
                          </button>
                        )}
                        {onMovements && (
                          <button type="button" className={`${styles.linkButton} ${styles.smallBlock}`}
                            onClick={() => onMovements("client", c.id)}>
                            {i18n.t("projectRows.movements")}
                          </button>
                        )}
                      </th>
                    )}
                    {a ? (
                      <>
                        <td>{formatAmount(a.sold, a.currency)}</td>
                        <td>{formatAmount(a.paid, a.currency)}</td>
                        <td className={a.due > 0 ? overview.negative : overview.in}>
                          {a.due < 0 ? `${i18n.t("sales.paidAhead")} ` : ""}{formatAmount(Math.abs(a.due), a.currency)}
                        </td>
                      </>
                    ) : (
                      <td colSpan={3} className={overview.muted}>{i18n.t("sales.noLines")}</td>
                    )}
                    {i === 0 && (
                      <td rowSpan={amounts.length}>
                        {c.dueDate && (
                          <div className={DUE_CLASS[dueState(c)] ?? ""}>
                            {day(c.dueDate)}
                            {dueState(c) === "late" && ` · ${i18n.t("sales.late")}`}
                            {dueState(c) === "today" && ` · ${i18n.t("sales.dueToday")}`}
                          </div>
                        )}
                        {owedAmounts(c).length > 0 && !closed && (
                          <button type="button" className={styles.linkButton} onClick={() => remind(c)}>
                            {i18n.t("sales.remind")}
                          </button>
                        )}
                        {c.remindedAt && (
                          <div className={overview.muted}>{i18n.t("sales.remindedOn", { date: day(c.remindedAt) })}</div>
                        )}
                      </td>
                    )}
                  </tr>
                ));
              })}
            </tbody>
          </table>
        </div>
        <LongListMore state={clientList} />
        </>
      ))}

      {showItems && stock.length > 0 && (
        <>
          <h4 className={styles.statementTitle}>{i18n.t("sales.stock")}</h4>
          <LongListSearch state={stockList} label={i18n.t("longList.searchItems")} />
          <div className={styles.tableWrap}>
            <table className={styles.partnersTable}>
              <thead>
                <tr>
                  <th scope="col">{i18n.t("sales.itemColumn")}</th>
                  <th scope="col">{i18n.t("sales.bought")}</th>
                  <th scope="col">{i18n.t("sales.soldUnits")}</th>
                  <th scope="col">{i18n.t("sales.left")}</th>
                  <th scope="col">{i18n.t("sales.averageCost")}</th>
                  <th scope="col">{i18n.t("sales.itemProfit")}</th>
                  <th scope="col">{i18n.t("sales.stockValue")}</th>
                </tr>
              </thead>
              <tbody>
                {stockList.shown.map((s) => {
                  const unit = unitName(items.find((i) => i.id === s.id), t);
                  return (
                    <tr key={s.id}>
                      <th scope="row">{s.name}</th>
                      <td>{round2(s.bought)} {unit}</td>
                      <td>{round2(s.sold)} {unit}</td>
                      <td className={s.left < 0 ? overview.negative : ""}>{round2(s.left)} {unit}</td>
                      <td>{formatAmount(s.averageCost, s.currency)}</td>
                      <td className={s.profit < 0 ? overview.negative : overview.in}>{formatAmount(s.profit, s.currency)}</td>
                      <td>{formatAmount(s.stockValue, s.currency)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <LongListMore state={stockList} />
          {stock.some((s) => s.left < 0) && <p className={overview.muted}>{i18n.t("sales.negativeStock")}</p>}
          {stock.every((s) => s.bought === 0) && <p className={overview.muted}>{i18n.t("sales.stockHint")}</p>}
        </>
      )}

      {showItems && items.length === 0 && <p className={overview.muted}>{i18n.t("projectTabs.noItems")}</p>}

      {showItems && items.length > 0 && (
        <>
          <h4 className={styles.statementTitle}>{i18n.t("sales.itemsList")}</h4>
          <LongListSearch state={itemList} label={i18n.t("longList.searchItems")} />
          {itemList.shown.length > 0 && (
            <ul className={styles.statement}>
              {itemList.shown.map((it) => (
                <li key={it.id} className={`${styles.statementRow} ${styles.itemRow}`}>
                  <span>{it.name}</span>
                  <span className={overview.muted}>
                    {it.price != null ? formatAmount(it.price, it.currency) : it.currency} / {unitName(it, t)}
                  </span>
                  {!closed && (
                    <button type="button" className={styles.linkButton} onClick={() => setEditing({ kind: "items", id: it.id })}>
                      {i18n.t("buttons.edit")}
                    </button>
                  )}
                </li>
              ))}
            </ul>
          )}
          <LongListMore state={itemList} />
        </>
      )}

      {showSales && <h4 className={styles.statementTitle}>{i18n.t("sales.saleLines")}</h4>}
      {!showSales ? null : salesQuery.isLoading ? (
        <p className={overview.empty}>{i18n.t("messages.loading")}</p>
      ) : sales.length === 0 ? (
        <p className={overview.muted}>{i18n.t(closed ? "sales.noSales" : "sales.noSalesHint")}</p>
      ) : (
        <>
        <LongListSearch state={saleList} label={i18n.t("longList.searchSales")} />
        <ul className={styles.statement}>
          {saleList.shown.map((line) => (
            <li key={line.id} className={`${styles.statementRow} ${styles.saleRow}`}>
              <span className={overview.muted}>{day(line.date)}</span>
              <span>
                {clientName(line.clientId)}
                <span className={overview.muted}> · {saleTitle(line, items, t)}</span>
                {!line.itemId && line.quantity !== 1 && (
                  <span className={overview.muted}> · {round2(line.quantity)} × {formatAmount(line.unitPrice, line.currency)}</span>
                )}
              </span>
              <span className={styles.saleAmountCell}>
                <strong>{formatAmount(line.amount, line.currency)}</strong>
                {statuses[line.id] && (
                  <span className={`${styles.saleStatus} ${styles[`status_${statuses[line.id].status}`]}`}>
                    {statuses[line.id].status === "partial"
                      ? i18n.t("sales.status.partial", { amount: formatAmount(statuses[line.id].left, line.currency) })
                      : statuses[line.id].status === "paid" ? i18n.t("sales.status.paid") : i18n.t("sales.status.unpaid")}
                  </span>
                )}
              </span>
              {!closed && (
                <span className={styles.rowActions}>
                  <button type="button" className={styles.linkButton} onClick={() => setSale(line)}>{i18n.t("buttons.edit")}</button>
                  <button type="button" className={styles.linkButton} disabled={removal.isPending}
                    onClick={() => askDelete(line)}>{i18n.t("buttons.delete")}</button>
                </span>
              )}
            </li>
          ))}
        </ul>
        <LongListMore state={saleList} />
        </>
      )}

      {editing?.kind === "clients" && (
        <ClientsFormModal project={project} editId={editing.id} onClose={() => setEditing(null)} />
      )}
      {editing?.kind === "items" && (
        <ItemsFormModal project={project} editId={editing.id} onClose={() => setEditing(null)} />
      )}
      {(adding || sale) && (
        <SaleFormModal project={project} sale={sale} accounts={accounts}
          onClose={() => { setSale(null); onAddingDone?.(); }} />
      )}
      {client && (
        <ClientStatement client={clients.find((c) => c.id === client.id) ?? client} project={project} sales={sales}
          transactions={transactions} onClose={() => setClient(null)} />
      )}
    </section>
  );
};

export default SalesSection;
