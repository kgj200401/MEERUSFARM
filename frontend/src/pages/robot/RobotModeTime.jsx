export default function RobotModeTime() {
  // 00 ~ 23
  const hours = Array.from({ length: 24 }, (_, i) => i);

  return (
    <div className="panel modeTimePanel">
      <div className="panelHeader">
        <div className="panelTitle">작동 모드 시간</div>
        <button className="pfBtn" type="button">전체 ▾</button>
      </div>

      <div className="miniBars miniBars24">
        {hours.map((h) => {
          // ✅ 데모용 높이(나중에 API 값으로 바꿔 끼우면 됨)
          const auto = 35 + (h % 7) * 4;     // 35~59
          const manual = 18 + (h % 5) * 3;   // 18~30

          return (
            <div key={h} className="miniBarCol">
              <div className="miniBar">
                <div className="miniBarAuto" style={{ height: `${auto}%` }} />
                <div className="miniBarManual" style={{ height: `${manual}%` }} />
              </div>

              <div className="miniBarLabel">
                {String(h).padStart(2, "0")}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
