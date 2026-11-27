import { runtime, useSession } from "./runtime";
import { input } from "../input/InputManager";
import { useGame } from "../../stores/game";
import { buildTrack } from "../tracks/trackBuilder";
import { getTrack } from "../../config/tracks";
const trackCache = new Map<string, ReturnType<typeof buildTrack>>();
const debug = {
  runtime,
  input,
  session: useSession,
  store: useGame,
  route() {
    const id = useSession.getState().options.track;
    if (!trackCache.has(id)) trackCache.set(id, buildTrack(getTrack(id)));
    return trackCache.get(id)!;
  },
};
declare global {
  interface Window {
    __APEX_TEST__?: typeof debug;
  }
}
window.__APEX_TEST__ = debug;
