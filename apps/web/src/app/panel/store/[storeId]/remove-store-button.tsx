"use client";

import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import { Alert } from "@/components/ui/alert";
import { removeStore, type RemoveStoreState } from "./actions";

/** Requests confirmation before permanently removing a store from Sonar. */
export function RemoveStoreButton({
  storeId,
  storeFqdn,
}: {
  storeId: string;
  storeFqdn: string;
}) {
  const [state, action, pending] = useActionState<RemoveStoreState, FormData>(
    removeStore,
    {},
  );

  return (
    <form
      action={action}
      onSubmit={(event) => {
        if (
          !window.confirm(
            `Permanently remove ${storeFqdn} and its Sonar data, including stored credentials? This cannot be undone. The Shopify store itself will not be changed.`,
          )
        ) {
          event.preventDefault();
        }
      }}
      className="flex flex-col items-start gap-3"
    >
      <input type="hidden" name="storeId" value={storeId} />
      {state.error && <Alert>{state.error}</Alert>}
      <Button type="submit" variant="destructive" disabled={pending}>
        {pending ? "Removing..." : "Remove store"}
      </Button>
    </form>
  );
}
