import { PlayCircle, Clock3, Home, TriangleAlert, Battery } from "lucide-react";

export default function RobotActionCards({ robot, onAutoMode, onReturn, onStop }) {
  return (
    <div className="robotActions">
      <div className="raCard">
        <div className="raText">
          <div className="raTitle">작동 중</div>
          <div className="raSub">병충해 순찰</div>
          <div className="raBattery">
            <Battery size={28.8} />
            <span>{Number.isFinite(robot?.battery) ? `${robot.battery}%` : "-"}</span>
          </div>
        </div>
        <div className="raIconWrap raIconGreen">
          <PlayCircle size={36} />
        </div>
      </div>

      {/* ✅ 클릭 => 자동모드 선택 팝업 */}
      <button type="button" className="raCard raBtn" onClick={onAutoMode}>
        <div className="raText">
          <div className="raTitle">실행 중</div>
          <div className="raSub">자동 모드</div>
          <div className="raSmall">{robot?.name}</div>
        </div>
        <div className="raIconWrap raIconBlue">
          <Clock3 size={36} />
        </div>
      </button>

      {/* ✅ 클릭 => 귀환 선택 팝업 */}
      <button type="button" className="raCard raBtn" onClick={onReturn}>
        <div className="raText">
          <div className="raTitle">로봇 귀환</div>
          <div className="raSub">충전 스테이션</div>
        </div>
        <div className="raIconWrap raIconYellow">
          <Home size={36} />
        </div>
      </button>

      {/* ✅ 클릭 => 긴급정지 선택 팝업 */}
      <button type="button" className="raCard raBtn" onClick={onStop}>
        <div className="raText">
          <div className="raTitle">긴급 정지</div>
          <div className="raSub">즉시 중단</div>
        </div>
        <div className="raIconWrap raIconRed">
          <TriangleAlert size={36} />
        </div>
      </button>
    </div>
  );
}
