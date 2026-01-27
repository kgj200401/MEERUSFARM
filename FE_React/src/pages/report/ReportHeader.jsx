import { useState } from "react";
import { ChevronDown } from "lucide-react";

export default function ReportHeader({ farms, farmId, onFarmChange }) {
  const [open, setOpen] = useState(false);
  const farmName = farms.find((f) => f.id === farmId)?.name || "Farm";

  return (
    <div className="reportHeader">
      <div className="reportHeaderLeft">
        <div className="reportTitle">Report</div>

        <div className="reportSelectWrap">
          <button
            type="button"
            className="reportSelectBtn"
            onClick={() => setOpen((v) => !v)}
          >
            <span>{farmName}</span>
            <ChevronDown size={18} className={`reportChev ${open ? "rot" : ""}`} />
          </button>

          {open && (
            <div className="reportMenu">
              {farms.map((farm) => (
                <button
                  key={farm.id}
                  type="button"
                  className={`reportMenuItem ${farm.id === farmId ? "active" : ""}`}
                  onClick={() => {
                    onFarmChange(farm.id);
                    setOpen(false);
                  }}
                >
                  {farm.name}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
