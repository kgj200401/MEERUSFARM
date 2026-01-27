import { useState } from "react";
import { ChevronDown } from "lucide-react";

export default function FarmHeader({ farms, selectedFarmId, onFarmChange }) {
  const [open, setOpen] = useState(false);

  const selectedName = farms.find((f) => f.id === selectedFarmId)?.name || "Farm";

  return (
    <div className="farmHeader">
      <div className="farmHeaderLeft" style={{ position: "relative" }}>
        <button
          type="button"
          className="farmSelectBtn"
          onClick={() => setOpen((v) => !v)}
        >
          <span className="farmSelectLabel">{selectedName}</span>
          <ChevronDown size={18} className={`farmSelectChev ${open ? "rot" : ""}`} />
        </button>

        {open && (
          <div className="farmSelectMenu" role="menu">
            {farms.map((f) => (
              <button
                key={f.id}
                type="button"
                className={`farmSelectItem ${f.id === selectedFarmId ? "isActive" : ""}`}
                onClick={() => {
                  onFarmChange(f.id);
                  setOpen(false);
                }}
              >
                {f.name}
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
