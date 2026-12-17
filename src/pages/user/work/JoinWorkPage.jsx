import React, { useEffect } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import Button from "../../../components/btns/Button";
import LoadingSpinner from "../../../components/displays/LoadingSpinner.jsx";
import { acceptWorkerInvite, getWorkerInvite } from "../../../api/workService";
import { clearPendingInvite } from "../../../utils/projects/workerInvite.js";
import styles from "../../../styles/components/admin/admin.module.scss";
import i18n from "../../../configuration/i18n";

// why an invitation cannot be accepted, from the server's answer
const problemOf = (error) => {
  const status = error?.response?.status;
  if (status === 400) return "work.join.ownProject";
  if (status === 409) return "work.join.otherAccount";
  return "work.join.badLink";
};

// A signed-in user opened a worker's invitation: who invites him, to which project, as whom.
// Accepting links the worker to this account; "My work" then shows his days and wage.
const JoinWorkPage = () => {
  const { token } = useParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const invite = useQuery({ queryKey: ["workInvite", token], queryFn: () => getWorkerInvite(token), retry: false });
  const accept = useMutation({
    mutationFn: () => acceptWorkerInvite(token),
    onSuccess: (work) => {
      clearPendingInvite();
      queryClient.setQueryData(["work"], work);
      navigate("/user/work", { replace: true });
    },
  });

  // a link that cannot be used is not tried again after the next sign-in
  useEffect(() => {
    if (invite.isError) clearPendingInvite();
  }, [invite.isError]);

  const later = () => {
    clearPendingInvite();
    navigate("/user", { replace: true });
  };

  return (
    <div className={styles.page}>
      <h2 className={styles.title}>{i18n.t("work.join.title")}</h2>
      <section className={styles.card} aria-live="polite">
        {invite.isLoading ? (
          <LoadingSpinner />
        ) : invite.isError ? (
          <>
            <p className={styles.muted} role="alert" style={{ margin: 0 }}>{i18n.t(problemOf(invite.error))}</p>
            <div className={styles.actions}>
              <Link className={styles.quick} to="/user">{i18n.t("work.join.toOverview")}</Link>
            </div>
          </>
        ) : (
          <>
            <p style={{ margin: 0 }}>
              {i18n.t("work.join.invitedBy", {
                owner: invite.data.ownerName || i18n.t("work.join.someone"),
                project: invite.data.projectName,
                worker: invite.data.workerName,
              })}
            </p>
            <p className={styles.muted} style={{ margin: 0 }}>{i18n.t("work.join.whatYouSee")}</p>
            {accept.isError && (
              <p className={styles.muted} role="alert" style={{ margin: 0 }}>{i18n.t(problemOf(accept.error))}</p>
            )}
            <div className={styles.actions}>
              <Button type="button" text={accept.isPending ? i18n.t("buttons.loading") : i18n.t("work.join.accept")}
                disabled={accept.isPending} onClick={() => accept.mutate()} />
              <Button type="button" variant="cancel" text={i18n.t("work.join.later")} onClick={later} />
            </div>
          </>
        )}
      </section>
    </div>
  );
};

export default JoinWorkPage;