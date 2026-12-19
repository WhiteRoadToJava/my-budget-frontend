import React from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import MessageThread from "./MessageThread";
import { getMyMessages, sendMyMessage } from "../../api/workService";
import { messageRequest } from "../../utils/projects/messages";
import i18n from "../../configuration/i18n";

// The worker's thread with one project ("My work"): messages, and objections about a day or a payment.
const WorkMessages = ({ projectId, workerId, payments, objection, onCancelObjection }) => {
  const queryClient = useQueryClient();
  const key = ["workMessages", projectId, workerId];
  const thread = useQuery({ queryKey: key, queryFn: () => getMyMessages(projectId, workerId) });
  const send = useMutation({
    mutationFn: (text) => sendMyMessage(projectId, workerId, messageRequest(text, objection)),
    onSuccess: (saved) => {
      queryClient.setQueryData(key, (old = []) => [...old, saved]);
      onCancelObjection?.();
    },
  });

  // reading the thread marks the owner's messages read: refresh the count on the card
  React.useEffect(() => {
    if (thread.isSuccess) queryClient.invalidateQueries({ queryKey: ["work"] });
  }, [thread.isSuccess, thread.dataUpdatedAt, queryClient]);

  const error = send.isError
    ? i18n.t(send.error?.response?.status === 409 ? "workMessages.tooMany" : "workMessages.sendError")
    : thread.isError ? i18n.t("workMessages.loadError") : "";

  return (
    <MessageThread
      me="worker"
      messages={thread.data ?? []}
      payments={payments}
      loading={thread.isLoading}
      error={error}
      sending={send.isPending}
      objection={objection}
      onCancelObjection={onCancelObjection}
      onSend={async (text) => {
        try {
          await send.mutateAsync(text);
          return true;
        } catch {
          return false;
        }
      }}
    />
  );
};

export default WorkMessages;