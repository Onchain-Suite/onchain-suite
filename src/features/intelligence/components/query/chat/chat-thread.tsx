import { memo } from "react";

import { ChatMessage } from "./chat-message";
import type {
  ChatMessage as ChatMessageData,
  ConversionBindings,
} from "@/features/intelligence/types/query";

interface ChatThreadProps {
  messages: ChatMessageData[];
  chainCoverageLabel: string;
  conversions: ConversionBindings;
}

/** The conversation so far; re-renders only when a message is added. */
export const ChatThread = memo(function ChatThread({
  messages,
  chainCoverageLabel,
  conversions,
}: ChatThreadProps) {
  return (
    <>
      {messages.map((message) => (
        <ChatMessage
          key={message.id}
          message={message}
          chainCoverageLabel={chainCoverageLabel}
          conversions={conversions}
        />
      ))}
    </>
  );
});
