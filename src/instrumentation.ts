export async function register() {
  if (process.env.NEXT_RUNTIME !== "nodejs" || process.env.IN_PROCESS_JOBS !== "true") return;
  const { startInProcessJobs } = await import("./server/services/jobs");
  startInProcessJobs();
}
