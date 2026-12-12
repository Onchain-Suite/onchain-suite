/*
 * The pieces every settings panel is built from, after the reference Loop
 * builder: a header naming the step, what is still missing said once under
 * it, plain labelled fields, and a footer to remove the step. Everything
 * saves as it changes, so there is no Apply button. One component per file
 * under `./panel/`; this entry keeps the import path (and the stylesheet).
 */
import "./step-panel.css";

export { Field, type FieldProps } from "./panel/field";
export { PanelFoot, type PanelFootProps } from "./panel/panel-foot";
export { PanelHead, type PanelHeadProps } from "./panel/panel-head";
export { PanelTodo } from "./panel/panel-todo";
export { Seg, type SegProps } from "./panel/seg";
export { TextField, type TextFieldProps } from "./panel/text-field";
export { Toggle, type ToggleProps } from "./panel/toggle";
