/** The room's lighting behind everything (beams + washes from the current cue) and the film grain on top. */
export function StageLights() {
  return (
    <div className="sh-stage" aria-hidden>
      <div className="sh-stage__wash" />
      <div className="sh-stage__beam sh-stage__beam--l" />
      <div className="sh-stage__beam sh-stage__beam--r" />
      <div className="sh-stage__vignette" />
    </div>
  );
}

export function Grain() {
  return <div className="sh-grain" aria-hidden />;
}
