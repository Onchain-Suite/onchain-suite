import type { ImportedImage } from "../utils/content-import";

/** What a content dialog hands the editor: the image and its alt text. */
export interface ContentImage extends ImportedImage {
  alt: string;
}
