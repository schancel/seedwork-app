export function WorkStrip({ neighbours, steward, prominent = false }: { neighbours: number; steward: number; prominent?: boolean }) {
  const tasks = neighbours === 1 ? "task" : "tasks";
  return (
    <p className={prominent ? "text-base font-medium text-ink/80" : "text-sm font-medium text-ink/70"}>
      Neighbours did {neighbours} {tasks} · Steward did {steward}
    </p>
  );
}
