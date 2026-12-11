"use client";

import { useActionState } from "react";
import { IconPlus } from "@tabler/icons-react";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { beginConnectStoreFlow, type ConnectStoreState } from "./actions";

export function NewStoreForm() {
  const [state, action, pending] = useActionState<ConnectStoreState, FormData>(
    beginConnectStoreFlow,
    {},
  );

  return (
    <form action={action} className="flex flex-col gap-4">
      <Field
        id="shop"
        label="Dominio dello store"
        hint="Il dominio .myshopify.com, lo trovi in Impostazioni › Domini"
        error={state.error}
      >
        <Input
          id="shop"
          name="shop"
          placeholder="mio-store.myshopify.com"
          defaultValue={state.shop}
          autoComplete="off"
          autoCapitalize="none"
          spellCheck={false}
          required
          aria-invalid={state.error ? true : undefined}
          aria-describedby={state.error ? "shop-error" : undefined}
        />
      </Field>
      <Button type="submit" className="w-full" size="lg" disabled={pending}>
        <IconPlus /> Connetti
      </Button>
    </form>
  );
}
