import { useState } from "react";
import { toast } from "sonner";

import { readFileAsText } from "@/settings/utils/push-credentials-format";

/**
 * Secret text (pasted or read from an uploaded file) plus the loaded file
 * name. Held in local state only; never logged or echoed anywhere else.
 */
export function usePushCredentialsFileText(readErrorMessage: string) {
  const [text, setText] = useState("");
  const [fileName, setFileName] = useState<string | null>(null);

  const onFile = async (file: File | undefined) => {
    if (!file) return;
    try {
      setText(await readFileAsText(file));
      setFileName(file.name);
    } catch {
      toast.error(readErrorMessage);
    }
  };

  const clear = () => {
    setText("");
    setFileName(null);
  };

  return { text, setText, fileName, setFileName, onFile, clear };
}
