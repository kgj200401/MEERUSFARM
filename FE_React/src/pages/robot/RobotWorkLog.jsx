export default function RobotWorkLog({ logs }) {
  return (
    <div className="panel robotWorkLog">
      <div className="panelHeader">
        <div className="panelTitle">작업 로그</div>
        <div className="panelFilters">
          <button className="pfBtn" type="button">작업 별 ▾</button>
          <button className="pfBtn" type="button">일자 별 ▾</button>
          <button className="pfBtn" type="button">상태 별 ▾</button>
        </div>
      </div>

      <div className="logTableWrap">
        <table className="logTable">
          <thead>
            <tr>
              <th>로그명</th>
              <th>작업</th>
              <th>일자</th>
              <th>상태</th>
              <th>진행률</th>
            </tr>
          </thead>
          <tbody>
            {logs.map((l) => (
              <tr key={l.id}>
                <td className="logTitle">{l.title}</td>
                <td>{l.work}</td>
                <td>{l.date}</td>
                <td><span className="statusPill">{l.status}</span></td>
                <td>{l.progress}%</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
