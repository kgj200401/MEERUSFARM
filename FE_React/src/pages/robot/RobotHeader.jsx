import { useState } from "react";
import { ChevronDown } from "lucide-react";

export default function RobotHeader({ robots, selectedRobotId, onChangeRobot }) {
  const [open, setOpen] = useState(false);

  const selected = robots.find((r) => r.id === selectedRobotId) || robots[0];

  return (
    <div className="robotHeader">
      <div className="robotSelectWrap">
        <button className="robotSelectBtn" type="button" onClick={() => setOpen((v) => !v)}>
          <span>{selected?.name || "Robot"}</span>
          <ChevronDown size={18} className={`robotChev ${open ? "rot" : ""}`} />
        </button>

        {open && (
          <div className="robotSelectMenu">
            {robots.map((r) => (
              <button
                key={r.id}
                type="button"
                className={`robotSelectItem ${r.id === selectedRobotId ? "active" : ""}`}
                onClick={() => {
                  onChangeRobot(r.id);
                  setOpen(false);
                }}
              >
                {r.name}
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
