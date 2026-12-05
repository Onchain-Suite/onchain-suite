import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

import { CustomFormApi } from "../custom-form-api";
import { ShareHostedBlock } from "./share-hosted-block";
import { ShareWidgetBlock } from "./share-widget-block";
import type { FormSurface } from "@/forms/forms.catalog";
import type { CaptureFieldSpec } from "@/forms/forms.service";
import { useFormShare } from "@/forms/hooks/use-form-share";

interface ShareTabProps {
  surface: FormSurface;
  publicUrl: string;
  embedCode: string;
  submitUrl: string;
  fields: CaptureFieldSpec[];
  allowedOrigins: string[];
}

export function ShareTab({
  surface,
  publicUrl,
  embedCode,
  submitUrl,
  fields,
  allowedOrigins,
}: ShareTabProps) {
  const share = useFormShare(publicUrl);
  return (
    <Tabs defaultValue="share" className="space-y-4">
      <TabsList>
        <TabsTrigger value="share">
          {surface === "hosted" ? "Hosted page" : "Share & embed"}
        </TabsTrigger>
        <TabsTrigger value="api">Post from your own form</TabsTrigger>
      </TabsList>
      <TabsContent value="share">
        {surface === "hosted" ? (
          <ShareHostedBlock publicUrl={publicUrl} share={share} />
        ) : (
          <ShareWidgetBlock
            publicUrl={publicUrl}
            embedCode={embedCode}
            submitUrl={submitUrl}
            onCopy={share.copy}
          />
        )}
      </TabsContent>
      <TabsContent value="api">
        <CustomFormApi
          submitUrl={submitUrl}
          fields={fields}
          allowedOrigins={allowedOrigins}
        />
      </TabsContent>
    </Tabs>
  );
}
