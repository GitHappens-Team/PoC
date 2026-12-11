export default async function OrgRootLayout({
  params,
  children,
}: LayoutProps<"/panel/org/[orgId]">) {
  const { orgId } = await params;

  return children;
}
