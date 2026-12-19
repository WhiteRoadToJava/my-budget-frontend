import React, { useState } from "react";
import Button from "../btns/Button";
import CreateExpense from "../expenses/CreateExpense";
import WorkersFormModal from "./WorkersFormModal";
import AttendanceModal from "./AttendanceModal";
import { isArchived } from "../../utils/accounts/accountList";
import { formatAmount } from "../../utils/currencies/amountFormat";
import { reminderLink } from "../../utils/projects/reminders";
import { balanceState, balancesById, workerStatementText } from "../../utils/projects/workers";
import overview from "../../styles/components/overview/overview.module.scss";
import styles from "../../styles/pages/projects/projects.module.scss";
import i18n from "../../configuration/i18n";
import { getMessagesInbox, inviteWorker, unlinkWorker } from "../../api/projectService";
import { inviteLink, inviteText, myFirstName, whatsappTo } from "../../utils/projects/workerInvite";
const stateClass = { owed: overview.negative, advance: overview.out, settled: overview.in };
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useSearchParams } from "react-router-dom";
import { inboxByWorker, workerPayments } from "../../utils/projects/messages";
import WorkerMessagesModal from "./WorkerMessagesModal";
import { LongListMore, LongListSearch } from "../elements/LongList";
import { useLongList } from "../../hooks/useLongList";
// The workers of a project: what each earned (due), got (paid) and the balance, with his days,
// a payment (an expense of the project paid to him) and a statement for WhatsApp.
// Wages owed are shown here and next to the profit; they are not taken from the profit.
const byName = (w) => w.name;

const WorkersSection = ({ project, accounts, closed, transactions = [], onMovements }) => {
  const [editing, setEditing] = useState(null); // "new" or the id of the worker being edited
  const [daysOf, setDaysOf] = useState(null);
  const [paying, setPaying] = useState(null);
  const workers = project.workers ?? [];
  const list = useLongList(workers, byName);
  const balances = balancesById(project);
  const t = (key, values) => i18n.t(key, values);
  const queryClient = useQueryClient();
  const [linkError, setLinkError] = useState("");
  // a notification opens the thread: /user/projects/<id>?messages=<workerId>
  const [params, setParams] = useSearchParams();
  const [messagesOf, setMessagesOf] = useState(() => params.get("messages"));
  const closeMessages = () => {
    setMessagesOf(null);
    if (params.has("messages")) {
      params.delete("messages");
      params.set("tab", "workers"); // the tab was open because of ?messages: keep it
      setParams(params, { replace: true });
    }
  };
  const inbox = useQuery({
    queryKey: ["projectInbox", project.id],
    queryFn: () => getMessagesInbox(project.id),
    enabled: workers.length > 0,
    refetchInterval: 60 * 1000,
  });
  const news = inboxByWorker(inbox.data);

  // a new link for the worker, sent by WhatsApp (to his phone, or the chooser without one).
  // The window opens before the request so the browser does not block it as a popup.
  const invite = useMutation({
    mutationFn: ({ worker }) => inviteWorker(project.id, worker.id),
    onSuccess: ({ token }, { worker, win }) => {
      const text = inviteText({
        t, ownerName: myFirstName(), projectName: project.name,
        link: inviteLink(window.location.origin, token)
      });
      const url = whatsappTo(worker.phone, text);
      if (win) win.location.href = url;
      else window.open(url, "_blank", "noopener");
    },
    onError: (_err, { win }) => {
      win?.close();
      setLinkError(t("work.inviteError"));
    },
  });
  const unlink = useMutation({
    mutationFn: (worker) => unlinkWorker(project.id, worker.id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["projects"] }),
    onError: () => setLinkError(t("work.unlinkError")),
  });
  const startInvite = (worker) => {
    setLinkError("");
    invite.mutate({ worker, win: window.open("", "_blank") });
  };
  const confirmUnlink = (worker) => {
    setLinkError("");
    if (window.confirm(t("work.unlinkConfirm", { name: worker.name }))) unlink.mutate(worker);
  };

  const rate = (w) =>
    w.payType === "FIXED"
      ? t("workers.jobsCount", { count: (w.jobs ?? []).length })
      : `${formatAmount(w.rate, w.currency)} / ${t(w.payType === "MONTHLY" ? "workers.perMonth" : "workers.perDay")}`;

  const share = (w) => {
    const text = workerStatementText({ worker: w, balance: balances[w.id], project, money: formatAmount, t });
    if (w.phone) window.open(reminderLink(w.phone, text), "_blank", "noopener");
    else window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, "_blank", "noopener");
  };

  return (
    <section className={overview.card} aria-labelledby="project-workers">
      <div className={overview.cardHeader}>
        <h3 id="project-workers" className={overview.cardTitle}>{t("workers.title")}</h3>
        <Button variant="secondary" disabled={closed}
          text={t(workers.length ? "workers.add" : "workers.addFirst")} onClick={() => setEditing("new")} />
      </div>

      {workers.length === 0 ? (
        <p className={overview.muted}>{t("workers.none")}</p>
      ) : (
        <>
        <LongListSearch state={list} label={t("longList.searchWorkers")} />
        <div className={styles.tableWrap}>
          <table className={styles.partnersTable}>
            <thead>
              <tr>
                <th scope="col">{t("workers.workerColumn")}</th>
                <th scope="col">{t("workers.due")}</th>
                <th scope="col">{t("workers.paid")}</th>
                <th scope="col">{t("workers.balance")}</th>
                <th scope="col"><span className={styles.srOnly}>{t("workers.actions")}</span></th>
              </tr>
            </thead>
            <tbody>
              {list.shown.map((w) => {
                const b = balances[w.id] ?? { due: 0, paid: 0, balance: 0 };
                const state = balanceState(b.balance);
                return (
                  <tr key={w.id}>
                    <th scope="row">
                      <button type="button" className={styles.linkButton} onClick={() => setDaysOf(w)}>{w.name}</button>
                      <span className={`${styles.small} ${styles.smallBlock}`}>
                        {t(`workers.payTypes.${w.payType}`)} · {rate(w)}
                        {w.endDate ? ` · ${t("workers.ended")}` : ""}
                      </span>
                      {w.linked && <span className={`${styles.small} ${styles.smallBlock}`}>{t("work.inApp")}</span>}
                      {(news[w.id]?.openObjections ?? 0) > 0 && (
                        <span className={`${styles.small} ${styles.smallBlock} ${overview.negative}`}>
                          {t("workMessages.openObjections", { count: news[w.id].openObjections })}
                        </span>
                      )}
                      {b.monthSoFar != null && (
                        <span className={`${styles.small} ${styles.smallBlock}`}>{t("workers.monthSoFar")}: {formatAmount(b.monthSoFar, w.currency)}</span>
                      )}
                    </th>
                    <td>{formatAmount(b.due, w.currency)}</td>
                    <td>{formatAmount(b.paid, w.currency)}</td>
                    <td className={stateClass[state]}>
                      {formatAmount(Math.abs(b.balance), w.currency)}
                      <span className={`${styles.small} ${styles.smallBlock}`}>{t(`workers.state.${state}`)}</span>
                    </td>
                    <td className={styles.rowActions}>
                      <button type="button" className={styles.linkButton} onClick={() => setMessagesOf(w.id)}>
                        {t("workMessages.title")}
                        {(news[w.id]?.unread ?? 0) > 0 && (
                          <span className={styles.countBadge} aria-label={t("workMessages.unread", { count: news[w.id].unread })}>
                            {news[w.id].unread}
                          </span>
                        )}
                      </button>
                      <button type="button" className={styles.linkButton} onClick={() => setDaysOf(w)}>
                        {t(w.payType === "FIXED" ? "workers.jobs" : "workers.days")}
                      </button>
                      <button type="button" className={styles.linkButton} disabled={closed} onClick={() => setPaying(w)}>
                        {t("workers.pay")}
                      </button>
                      <button type="button" className={styles.linkButton} disabled={closed} onClick={() => setEditing(w.id)}>
                        {t("buttons.edit")}
                      </button>
                      {onMovements && (
                        <button type="button" className={styles.linkButton} onClick={() => onMovements("worker", w.id)}>
                          {t("projectRows.movements")}
                        </button>
                      )}
                      <button type="button" className={styles.linkButton} onClick={() => share(w)}>
                        {t("workers.statement")}
                      </button>
                      {w.linked ? (
                        <button type="button" className={styles.linkButton} disabled={unlink.isPending}
                          onClick={() => confirmUnlink(w)}>
                          {t("work.unlink")}
                        </button>
                      ) : (
                        <button type="button" className={styles.linkButton} disabled={closed || invite.isPending}
                          onClick={() => startInvite(w)}>
                          {t("work.invite")}
                        </button>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <LongListMore state={list} />
        </>
      )}
      {linkError && <p className={overview.negative} role="alert">{linkError}</p>}
      <p className={overview.muted}>{t("workers.rules")}</p>
      {messagesOf && workers.some((w) => w.id === messagesOf) && (
        <WorkerMessagesModal project={project} worker={workers.find((w) => w.id === messagesOf)}
          payments={workerPayments(transactions, project.id, messagesOf)} onClose={closeMessages} />
      )}
      {editing && (
        <WorkersFormModal project={project} editId={editing === "new" ? null : editing} onClose={() => setEditing(null)} />
      )}
      {daysOf && daysOf.payType !== "FIXED" && (
        <AttendanceModal project={project} worker={workers.find((w) => w.id === daysOf.id) ?? daysOf}
          balance={balances[daysOf.id]} closed={closed} onClose={() => setDaysOf(null)} />
      )}
      {daysOf && daysOf.payType === "FIXED" && (
        <WorkersFormModal project={project} editId={daysOf.id} onClose={() => setDaysOf(null)} />
      )}
      {paying && (
        <CreateExpense isOpen isClose={() => setPaying(null)} accounts={accounts.filter((a) => !isArchived(a))}
          initialData={{
            projectId: project.id,
            workerId: paying.id,
            amount: (balances[paying.id]?.balance ?? 0) > 0 ? String(balances[paying.id].balance) : "",
            description: t("workers.payDescription", { name: paying.name }),
            currency: paying.currency,
          }} />
      )}
    </section>
  );
};

export default WorkersSection;