import { useState } from "react";
import { ChevronDown } from "lucide-react";

export default function GalleryHeader({ farms, farmId, onFarmChange }) {
  const [open, setOpen] = useState(false);
  const farmName = farms.find((f) => f.id === farmId)?.name || "Farm";

  return (
    <div className="galleryHeader">
      <div className="galleryHeaderLeft">
        <div className="galleryTitle">Gallery</div>

        <div className="farmSelectWrap">
          <button
            type="button"
            className="farmSelectBtn"
            onClick={() => setOpen((v) => !v)}
          >
            <span>{farmName}</span>
            <ChevronDown size={18} className={`farmChev ${open ? "rot" : ""}`} />
          </button>

          {open && (
            <div className="farmMenu">
              {farms.map((f) => (
                <button
                  key={f.id}
                  type="button"
                  className={`farmItem ${f.id === farmId ? "active" : ""}`}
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
    </div>
  );
}
