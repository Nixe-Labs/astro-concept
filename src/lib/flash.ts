// The camera flash (spec §6). <FlashLayer/> registers the handler; anything can call flash().
export interface FlashOptions {
  /** 0–1 peak whiteness, default 1 */
  strength?: number;
  /** anamorphic blue lens streak across the middle */
  streak?: boolean;
}

type Handler = (o: FlashOptions) => Promise<void>;
let handler: Handler | null = null;

export const registerFlash = (h: Handler | null) => {
  handler = h;
};

/** Fires the flash; resolves at its peak, so callers can swap what's underneath while the screen is white. */
export const flash = (o: FlashOptions = {}): Promise<void> => (handler ? handler(o) : Promise.resolve());
