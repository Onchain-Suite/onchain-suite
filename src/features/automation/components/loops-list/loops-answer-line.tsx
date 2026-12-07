import {
  loopsAnswer,
  type LoopsAnswerParams,
} from "@/automation/utils/loop-rows";

/** The header sentence: what is live and what it did. */
export function LoopsAnswerLine(props: LoopsAnswerParams) {
  const a = loopsAnswer(props);
  return (
    <>
      <b>{a.lead}</b>. {a.detail} <b>{a.conversions}</b> of them converted
      afterwards.{a.stopped ? ` ${a.stopped}` : null}
    </>
  );
}
