import React, { useEffect } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import Modal from "../modals/Modal";
import Button from "../btns/Button";
import MessageThread from "../work/MessageThread";
import { getWorkerMessages, resolveObjection, sendWorkerMessage } from "../../api/projectService";
import formStyles from "../../styles/components/debts/debtForm.module.scss";
import i18n from "../../configuration/i18n";

// The owner's thread with one worker: read, answer, and resolve the worker's objections.
const WorkerMessagesModal = ({ project, worker, payments, onClose }) => {
  const queryClient = useQueryClient();
  const key = ["workerMessages", project.id, worker.id];
  const thread = useQuery({ queryKey: key, queryFn: () => getWorkerMessages(project.id, worker.id) });
  const refreshInbox = () => queryClient.invalidateQueries({ queryKey: ["projectInbox", project.id] });

  // opening the thread marks the worker's messages read
  useEffect(() => {
    if (thread.isSuccess) refreshInbox();
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once per load of the thread
  }, [thread.isSuccess, thread.dataUpdatedAt]);

  const send = useMutation({
    mutationFn: (text) => sendWorkerMessage(project.id, worker.id, text),
    onSuccess: (saved) => queryClient.setQueryData(key, (old = []) => [...old, saved]),
  });
  const resolve = useMutation({
    mutationFn: ({ message, text }) => resolveObjection(project.id, worker.id, message.id, text),
    onSuccess: (messages) => {
      queryClient.setQueryData(key, messages);
      refreshInbox();
    },
  });

  const attempt = (mutation) => async (value) => {
    try {
      await mutation.mutateAsync(value);
      return true;
    } catch {
      return false;
    }
  };

  const error = send.isError || resolve.isError
    ? i18n.t("workMessages.sendError")
    : thread.isError ? i18n.t("workMessages.loadError") : "";

  return (
    <Modal isOpen onClose={onClose}>
      <div className={formStyles.formContainer}>
        <h2 className={formStyles.title}>{i18n.t("workMessages.with", { name: worker.name })}</h2>
        {!worker.linked && <p className={formStyles.hint}>{i18n.t("workMessages.notInApp")}</p>}
        <MessageThread
          me="owner"
          messages={thread.data ?? []}
          payments={payments}
          loading={thread.isLoading}
          error={error}
          sending={send.isPending || resolve.isPending}
          onSend={attempt(send)}
          onResolve={(message, text) => attempt(resolve)({ message, text })}
        />
        <div className={formStyles.buttonContainer}>
          <Button type="button" variant="cancel" text={i18n.t("buttons.close")} onClick={onClose} />
        </div>
      </div>
    </Modal>
  );
};

export default WorkerMessagesModal;