export interface EmailTemplateOption {
  id: string;
  name: string;
  subject: string;
  category: string;
  previewText: string;
  body: string;
  source?: string;
}
