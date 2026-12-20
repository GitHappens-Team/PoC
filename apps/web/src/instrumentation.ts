// Runs once when the server starts. Starting the Workflow World here (instead of on its
// first use) lets it resume the runs a restart interrupted: the local World keeps its
// queue in memory and only re-enqueues unfinished runs when it starts.
export async function register() {
  if (process.env.NEXT_RUNTIME !== "edge") {
    const { getWorld } = await import("workflow/runtime");
    const world = await getWorld();
    await world.start?.();
  }
}
