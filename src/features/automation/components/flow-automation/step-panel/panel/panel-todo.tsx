import type { ReactNode } from "react";

import { ExclamationCircleIcon } from "./panel-icons";

export interface PanelTodoProps {
  children: ReactNode;
}

/** What is still missing, said once under the header. */
export function PanelTodo({ children }: PanelTodoProps) {
  return (
    <p className="abp-todo">
      <ExclamationCircleIcon aria-hidden="true" />
      {children}
    </p>
  );
}
