export const readFileSnippetText = async (file: File, bytes: number) => {
  const blob = file.slice(0, Math.max(0, bytes));
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("Failed to read file"));
    reader.onload = () => resolve(String(reader.result ?? ""));
    reader.readAsText(blob);
  });
};
