import { SqlAssistant } from "./sql-assistant";
import { SqlEditor } from "./sql-editor";
import { SqlOutcome } from "./sql-outcome";
import type { UseQueryConversionsResult } from "@/features/intelligence/hooks/use-query-conversions";
import { useSqlAssistant } from "@/features/intelligence/hooks/use-sql-assistant";
import type { UseSqlRunResult } from "@/features/intelligence/hooks/use-sql-run";
import type { QueryScope } from "@/features/intelligence/types/query";

interface SqlSurfaceProps {
  scope: QueryScope;
  sql: UseSqlRunResult;
  conversions: UseQueryConversionsResult;
  onEmail: (email: string) => void;
}

/** The SQL editor with its AI assistant, and the run outcome beneath it. */
export function SqlSurface({
  scope,
  sql,
  conversions,
  onEmail,
}: SqlSurfaceProps) {
  const assistant = useSqlAssistant(scope);
  const isRunning =
    sql.runMutation.isPending || (!!sql.queryId && !sql.sqlStatusSettled);

  return (
    <>
      <SqlEditor
        sql={sql}
        isRunning={isRunning}
        assistant={
          <SqlAssistant
            assistant={assistant}
            onLoadSql={sql.loadSqlIntoEditor}
          />
        }
      />
      <SqlOutcome
        sql={sql}
        conversions={conversions}
        agentPending={false}
        onEmail={onEmail}
      />
    </>
  );
}
