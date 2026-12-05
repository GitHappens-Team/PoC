export default async function StoreDashboard({
  params,
}: PageProps<"/panel/[storeId]">) {
  const { storeId } = await params;

  return <>Hello! {storeId}</>;
}
