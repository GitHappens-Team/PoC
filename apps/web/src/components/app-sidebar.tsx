"use client";

import * as React from "react";

import { NavMain } from "@/components/nav-main";
import { NavProjects } from "@/components/nav-projects";
import { NavUser } from "@/components/nav-user";
import { StoreSwitcher, type SwitcherStore } from "@/components/store-switcher";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
  SidebarRail,
} from "@/components/ui/sidebar";
import {
  IconTerminal2,
  IconRobot,
  IconBook,
  IconSettings,
  IconFrame,
  IconChartPie,
  IconMap,
} from "@tabler/icons-react";

// This is sample data.
const data = {
  user: {
    name: "shadcn",
    email: "m@example.com",
    avatar: "/avatars/shadcn.jpg",
  },
  navMain: [
    {
      title: "PoC",
      url: "#",
      icon: <IconTerminal2 />,
      isActive: true,
      items: [
        {
          title: "Scan",
          url: (storeId: string) => `${storeId}/scan`,
        },
      ],
    },

    {
      title: "Settings",
      url: "#",
      icon: <IconSettings />,
      items: [
        {
          title: "General",
          url: "#",
        },
        {
          title: "Team",
          url: "#",
        },
        {
          title: "Billing",
          url: "#",
        },
        {
          title: "Limits",
          url: "#",
        },
      ],
    },
  ],
  projects: [],
};

export function AppSidebar({
  stores,
  currentStoreId,
  ...props
}: React.ComponentProps<typeof Sidebar> & {
  stores: SwitcherStore[];
  currentStoreId: string;
}) {
  return (
    <Sidebar collapsible="icon" {...props}>
      <SidebarHeader>
        <StoreSwitcher stores={stores} currentStoreId={currentStoreId} />
      </SidebarHeader>
      <SidebarContent>
        <NavMain storeId={currentStoreId} items={data.navMain} />
        <NavProjects projects={data.projects} />
      </SidebarContent>
      <SidebarFooter>
        <NavUser user={data.user} />
      </SidebarFooter>
      <SidebarRail />
    </Sidebar>
  );
}
