"use client";

import { useActionState } from "react";
import { IconPlus } from "@tabler/icons-react";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { UserOrganization } from "@repo/organization";
import { beginConnectStoreFlow, type ConnectStoreState } from "./actions";

export function NewStoreForm({ orgs }: { orgs: UserOrganization[] }) {
  const [state, action, pending] = useActionState<ConnectStoreState, FormData>(
    beginConnectStoreFlow,
    {},
  );

  return (
    <form action={action} className="flex flex-col gap-4">
      <Field
        id="org"
        label="Organization"
        hint="The organization you pick manages the store"
        error={state.orgError}
      >
        <Select
          name="org"
          defaultValue={state.org ?? orgs[0]?.organizationId}
          required
        >
          <SelectTrigger id="org" className="w-full">
            <SelectValue placeholder="Pick an organization" />
          </SelectTrigger>
          <SelectContent>
            {orgs.map((o) => (
              <SelectItem key={o.organizationId} value={o.organizationId}>
                {o.name} ({o.role})
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </Field>
      <Field
        id="shop"
        label="Store domain"
        hint="Its .myshopify.com domain, found in Settings › Domains"
        error={state.error}
      >
        <Input
          id="shop"
          name="shop"
          placeholder="my-store.myshopify.com"
          defaultValue={state.shop}
          autoComplete="off"
          autoCapitalize="none"
          spellCheck={false}
          required
          aria-invalid={state.error ? true : undefined}
          aria-describedby={state.error ? "shop-error" : undefined}
        />
      </Field>
      <Button type="submit" className="w-full" size="lg" disabled={pending || orgs.length === 0}>
        <IconPlus /> Connect
      </Button>
    </form>
  );
}
