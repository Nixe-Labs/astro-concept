// The X-ray view (Xray.tsx): html.xray turns the page into an engineering drawing of itself (xr.css); components read
// the store, the 3D scene reads rig.xray.
import { rig } from "./rig.ts";
import { useStage } from "./stage.ts";

export function setXray(on: boolean) {
  document.documentElement.classList.toggle("xray", on);
  useStage.setState({ xray: on });
  rig.xray = on ? 1 : 0;
}

export const useXray = () => useStage((s) => s.xray);
