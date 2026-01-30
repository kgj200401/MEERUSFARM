import { useEffect, useMemo, useState } from "react";
import { api } from "../../lib/api";
import "./masterPage.css";

const API_OPTIONS = [
  { id: "me", label: "/api/me", path: "/api/me", methods: ["GET", "PATCH", "DELETE"], inputs: [] },
  { id: "me_alarms", label: "/api/me/alarms", path: "/api/me/alarms", methods: ["GET", "PATCH"], inputs: [] },
  {
    id: "me_thresholds",
    label: "/api/me/thresholds",
    path: "/api/me/thresholds",
    methods: ["GET", "PATCH"],
    inputs: [
      { name: "temperature", in: "body" },
      { name: "humidity", in: "body" },
      { name: "ph", in: "body" },
      { name: "illumination", in: "body" },
      { name: "npk_n", in: "body" },
      { name: "npk_p", in: "body" },
      { name: "npk_k", in: "body" },
    ],
  },
  { id: "auth_signup", label: "/api/auth/signup", path: "/api/auth/signup", methods: ["POST"], inputs: [] },
  { id: "auth_login", label: "/api/auth/login", path: "/api/auth/login", methods: ["POST"], inputs: [] },
  { id: "auth_logout", label: "/api/auth/logout", path: "/api/auth/logout", methods: ["POST"], inputs: [] },
  { id: "auth_logout_all", label: "/api/auth/logout-all", path: "/api/auth/logout-all", methods: ["POST"], inputs: [] },
  {
    id: "auth_reset_request",
    label: "/api/auth/password/reset-request",
    path: "/api/auth/password/reset-request",
    methods: ["POST"],
    inputs: [],
  },
  {
    id: "auth_reset_confirm",
    label: "/api/auth/password/reset-confirm",
    path: "/api/auth/password/reset-confirm",
    methods: ["POST"],
    inputs: [],
  },
  { id: "auth_refresh", label: "/api/auth/refresh", path: "/api/auth/refresh", methods: ["POST"], inputs: [] },
  { id: "farms_list", label: "/api/farms", path: "/api/farms", methods: ["GET", "POST"], inputs: [] },
  {
    id: "farm_detail",
    label: "/api/farms/{farmId}",
    path: "/api/farms/{farmId}",
    methods: ["GET", "PATCH", "DELETE"],
    inputs: [{ name: "farmId", in: "path", required: true }],
  },
  {
    id: "farm_refresh_avg",
    label: "/api/farms/{farmId}/refresh-avg",
    path: "/api/farms/{farmId}/refresh-avg",
    methods: ["POST"],
    inputs: [{ name: "farmId", in: "path", required: true }],
  },
  {
    id: "farm_sectors",
    label: "/api/farms/{farmId}/sectors",
    path: "/api/farms/{farmId}/sectors",
    methods: ["GET", "POST"],
    inputs: [{ name: "farmId", in: "path", required: true }],
  },
  {
    id: "farm_sector_detail",
    label: "/api/farms/{farmId}/sectors/{sectorId}",
    path: "/api/farms/{farmId}/sectors/{sectorId}",
    methods: ["GET", "PATCH", "DELETE"],
    inputs: [
      { name: "farmId", in: "path", required: true },
      { name: "sectorId", in: "path", required: true },
    ],
  },
  {
    id: "farm_sector_status",
    label: "/api/farms/{farmId}/sectors/{sectorId}/{statusName}",
    path: "/api/farms/{farmId}/sectors/{sectorId}/{statusName}",
    methods: ["GET"],
    inputs: [
      { name: "farmId", in: "path", required: true },
      { name: "sectorId", in: "path", required: true },
      { name: "statusName", in: "path", required: true },
    ],
  },
  {
    id: "farm_sector_sensor_data",
    label: "/api/farms/{farmId}/sectors/{sectorId}/sensor-data",
    path: "/api/farms/{farmId}/sectors/{sectorId}/sensor-data",
    methods: ["GET"],
    inputs: [
      { name: "farmId", in: "path", required: true },
      { name: "sectorId", in: "path", required: true },
      { name: "timeout", in: "query" },
    ],
  },
  {
    id: "farm_logs",
    label: "/api/farms/{farmId}/logs",
    path: "/api/farms/{farmId}/logs",
    methods: ["GET", "POST"],
    inputs: [{ name: "farmId", in: "path", required: true }],
  },
  {
    id: "farm_reports",
    label: "/api/farms/{farmId}/reports",
    path: "/api/farms/{farmId}/reports",
    methods: ["GET", "POST"],
    inputs: [{ name: "farmId", in: "path", required: true }],
  },
  {
    id: "farm_map",
    label: "/api/farms/{farmId}/map",
    path: "/api/farms/{farmId}/map",
    methods: ["GET", "POST"],
    inputs: [{ name: "farmId", in: "path", required: true }],
  },
  {
    id: "farm_maps",
    label: "/api/farms/{farmId}/maps",
    path: "/api/farms/{farmId}/maps",
    methods: ["GET", "POST"],
    inputs: [{ name: "farmId", in: "path", required: true }],
  },
  {
    id: "farm_status",
    label: "/api/farms/{farmId}/{statusName}",
    path: "/api/farms/{farmId}/{statusName}",
    methods: ["GET", "POST"],
    inputs: [
      { name: "farmId", in: "path", required: true },
      { name: "statusName", in: "path", required: true },
    ],
  },
  {
    id: "farm_forms_maps",
    label: "/api/forms/{farmId}/maps",
    path: "/api/forms/{farmId}/maps",
    methods: ["GET", "POST"],
    inputs: [{ name: "farmId", in: "path", required: true }],
  },
  {
    id: "report_detail",
    label: "/api/reports/{reportId}",
    path: "/api/reports/{reportId}",
    methods: ["GET", "PATCH", "DELETE"],
    inputs: [{ name: "reportId", in: "path", required: true }],
  },
  {
    id: "report_summary",
    label: "/api/reports/{reportId}/summary",
    path: "/api/reports/{reportId}/summary",
    methods: ["GET", "POST"],
    inputs: [{ name: "reportId", in: "path", required: true }],
  },
  {
    id: "sector_photos",
    label: "/api/sectors/{sectorId}/photos",
    path: "/api/sectors/{sectorId}/photos",
    methods: ["GET", "POST"],
    inputs: [{ name: "sectorId", in: "path", required: true }],
  },
  {
    id: "sector_photos_latest",
    label: "/api/sectors/{sectorId}/photos/latest",
    path: "/api/sectors/{sectorId}/photos/latest",
    methods: ["GET"],
    inputs: [{ name: "sectorId", in: "path", required: true }],
  },
  {
    id: "sector_refresh_avg",
    label: "/api/sectors/{sectorId}/refresh-avg",
    path: "/api/sectors/{sectorId}/refresh-avg",
    methods: ["POST"],
    inputs: [{ name: "sectorId", in: "path", required: true }],
  },
  {
    id: "sector_plants",
    label: "/api/sectors/{sectorId}/plants",
    path: "/api/sectors/{sectorId}/plants",
    methods: ["GET", "POST"],
    inputs: [{ name: "sectorId", in: "path", required: true }],
  },
  {
    id: "photo_detail",
    label: "/api/photos/{photoId}",
    path: "/api/photos/{photoId}",
    methods: ["GET", "DELETE"],
    inputs: [{ name: "photoId", in: "path", required: true }],
  },
  {
    id: "plant_detail",
    label: "/api/plants/{plantId}",
    path: "/api/plants/{plantId}",
    methods: ["GET", "PATCH", "DELETE"],
    inputs: [{ name: "plantId", in: "path", required: true }],
  },
  { id: "dashboard_realtime", label: "/api/dashboard/realtime", path: "/api/dashboard/realtime", methods: ["GET"] },
  { id: "logs_warn", label: "/api/logs/warn", path: "/api/logs/warn", methods: ["POST"], inputs: [] },
  { id: "robots_list", label: "/api/robots", path: "/api/robots", methods: ["POST"], inputs: [] },
  {
    id: "robot_detail",
    label: "/api/robots/{robotId}",
    path: "/api/robots/{robotId}",
    methods: ["GET", "PATCH", "DELETE"],
    inputs: [{ name: "robotId", in: "path", required: true }],
  },
  {
    id: "robots_by_farm",
    label: "/api/robots/farms/{farmId}",
    path: "/api/robots/farms/{farmId}",
    methods: ["GET"],
    inputs: [{ name: "farmId", in: "path", required: true }],
  },
  {
    id: "robot_mode",
    label: "/api/robots/{robotId}/mode",
    path: "/api/robots/{robotId}/mode",
    methods: ["GET", "PATCH", "POST"],
    inputs: [{ name: "robotId", in: "path", required: true }],
  },
  {
    id: "robot_schedule",
    label: "/api/robots/{robotId}/schedule",
    path: "/api/robots/{robotId}/schedule",
    methods: ["GET", "POST", "DELETE"],
    inputs: [{ name: "robotId", in: "path", required: true }],
  },
  {
    id: "robot_pause",
    label: "/api/robots/{robotId}/actions/pause",
    path: "/api/robots/{robotId}/actions/pause",
    methods: ["POST"],
    inputs: [{ name: "robotId", in: "path", required: true }],
  },
  {
    id: "robot_work",
    label: "/api/robots/{robotId}/actions/work",
    path: "/api/robots/{robotId}/actions/work",
    methods: ["POST"],
    inputs: [{ name: "robotId", in: "path", required: true }],
  },
  {
    id: "robot_return",
    label: "/api/robots/{robotId}/actions/return",
    path: "/api/robots/{robotId}/actions/return",
    methods: ["POST"],
    inputs: [{ name: "robotId", in: "path", required: true }],
  },
  {
    id: "robot_logs",
    label: "/api/robots/{robotId}/logs",
    path: "/api/robots/{robotId}/logs",
    methods: ["GET"],
    inputs: [{ name: "robotId", in: "path", required: true }],
  },
  {
    id: "robot_routes",
    label: "/api/robots/{robotId}/routes",
    path: "/api/robots/{robotId}/routes",
    methods: ["GET"],
    inputs: [{ name: "robotId", in: "path", required: true }],
  },
  {
    id: "robot_settings",
    label: "/api/robots/{robotId}/settingse",
    path: "/api/robots/{robotId}/settingse",
    methods: ["GET", "PATCH"],
    inputs: [{ name: "robotId", in: "path", required: true }],
  },
  {
    id: "faq_category",
    label: "/api/faqs/categories/{categoryName}",
    path: "/api/faqs/categories/{categoryName}",
    methods: ["GET"],
    inputs: [{ name: "categoryName", in: "path", required: true }],
  },
  {
    id: "faq_detail",
    label: "/api/faqs/{faqId}",
    path: "/api/faqs/{faqId}",
    methods: ["GET"],
    inputs: [{ name: "faqId", in: "path", required: true }],
  },
  {
    id: "chat_sessions",
    label: "/api/chat/sessions",
    path: "/api/chat/sessions",
    methods: ["GET", "POST", "DELETE"],
    inputs: [],
  },
  {
    id: "chat_messages",
    label: "/api/chat/sessions/messages",
    path: "/api/chat/sessions/messages",
    methods: ["GET", "POST"],
    inputs: [],
  },
];

export default function MasterPage() {
  const [apiId, setApiId] = useState(API_OPTIONS[0].id);
  const [method, setMethod] = useState(API_OPTIONS[0].methods[0]);
  const [inputs, setInputs] = useState({});
  const [bodyText, setBodyText] = useState("");
  const [output, setOutput] = useState("");
  const [loading, setLoading] = useState(false);
  const [farmOptions, setFarmOptions] = useState([]);
  const [robotOptions, setRobotOptions] = useState([]);
  const [sectorOptions, setSectorOptions] = useState([]);
  const [reportOptions, setReportOptions] = useState([]);

  const selected = useMemo(() => API_OPTIONS.find((opt) => opt.id === apiId), [apiId]);
  const displayInputs = selected?.inputs || [];
  const farmIdValue = inputs.farmId || "";

  const normalizeList = (payload) => {
    if (Array.isArray(payload)) return payload;
    return (
      payload?.farms ||
      payload?.robots ||
      payload?.sectors ||
      payload?.reports ||
      payload?.data ||
      []
    );
  };

  useEffect(() => {
    let mounted = true;
    const loadFarms = async () => {
      try {
        const res = await api.get("/api/farms");
        const list = normalizeList(res.data);
        if (mounted) {
          setFarmOptions(
            list.map((item) => ({
              id: item.farmId || item.id,
              name: item.name || item.address || `Farm ${item.farmId || item.id}`,
              address: item.address,
            }))
          );
        }
      } catch {
        if (mounted) setFarmOptions([]);
      }
    };
    loadFarms();
    return () => {
      mounted = false;
    };
  }, []);

  useEffect(() => {
    let mounted = true;
    const loadByFarm = async () => {
      if (!farmIdValue) {
        setRobotOptions([]);
        setSectorOptions([]);
        setReportOptions([]);
        return;
      }

      try {
        const [sectorsRes, reportsRes, robotsRes] = await Promise.all([
          api.get(`/api/farms/${farmIdValue}/sectors`),
          api.get(`/api/farms/${farmIdValue}/reports`),
          api.get(`/api/robots/farms/${farmIdValue}`),
        ]);
        if (mounted) {
          setSectorOptions(
            normalizeList(sectorsRes.data).map((item) => ({
              id: item.sectorId || item.id,
              name: item.name || `Sector ${item.sectorId || item.id}`,
            }))
          );
          setReportOptions(
            normalizeList(reportsRes.data).map((item) => ({
              id: item.reportId || item.id,
              name: item.title || `Report ${item.reportId || item.id}`,
            }))
          );
          setRobotOptions(
            normalizeList(robotsRes.data).map((item) => ({
              id: item.robotId || item.id,
              name: item.name || item.SN || `Robot ${item.robotId || item.id}`,
            }))
          );
        }
      } catch {
        if (mounted) {
          setSectorOptions([]);
          setReportOptions([]);
        }
      }
    };
    loadByFarm();
    return () => {
      mounted = false;
    };
  }, [farmIdValue]);

  const onApiChange = (e) => {
    const nextId = e.target.value;
    const next = API_OPTIONS.find((opt) => opt.id === nextId);
    setApiId(nextId);
    setMethod(next?.methods[0] || "GET");
    setInputs({});
    setBodyText("");
    setOutput("");
  };

  const onMethodChange = (e) => {
    setMethod(e.target.value);
    setOutput("");
  };

  const onInputChange = (name) => (e) => {
    setInputs((prev) => ({ ...prev, [name]: e.target.value }));
  };

  const getOptionsForInput = (name) => {
    if (name === "farmId") return farmOptions;
    if (name === "robotId") return robotOptions;
    if (name === "sectorId") return sectorOptions;
    if (name === "reportId") return reportOptions;
    return [];
  };

  const buildUrl = () => {
    let url = selected?.path || "";
    displayInputs
      .filter((item) => item.in === "path")
      .forEach((item) => {
        const value = inputs[item.name];
        url = url.replace(`{${item.name}}`, encodeURIComponent(value || ""));
      });
    return url;
  };

  const handleExecute = async () => {
    if (!selected) return;
    const missing = displayInputs.filter(
      (item) => item.required && (!inputs[item.name] || String(inputs[item.name]).trim() === "")
    );
    if (missing.length) {
      setOutput(`Missing required: ${missing.map((m) => m.name).join(", ")}`);
      return;
    }
    const url = buildUrl();
    const query = {};
    const body = {};
    displayInputs.forEach((item) => {
      if (!inputs[item.name]) return;
      if (item.in === "query") query[item.name] = inputs[item.name];
      if (item.in === "body") body[item.name] = inputs[item.name];
    });

    let data = Object.keys(body).length ? body : undefined;
    if (bodyText.trim()) {
      try {
        data = JSON.parse(bodyText);
      } catch (err) {
        setOutput("Invalid JSON in body input.");
        return;
      }
    }

    setLoading(true);
    setOutput("Loading...");
    try {
      const res = await api.request({
        method: method.toLowerCase(),
        url,
        params: Object.keys(query).length ? query : undefined,
        data,
      });
      setOutput(JSON.stringify({ status: res.status, data: res.data }, null, 2));
    } catch (err) {
      const status = err?.response?.status;
      const data = err?.response?.data;
      setOutput(JSON.stringify({ status, data, message: err?.message }, null, 2));
    } finally {
      setLoading(false);
    }
  };

  const handleCopyApi = async () => {
    if (!selected) return;
    try {
      await navigator.clipboard.writeText(selected.path);
    } catch {
      // ignore copy failures
    }
  };

  return (
    <div className="masterPage">
      <div className="masterHeader">
        <div className="masterTitle">Master</div>
        <div className="masterSub">Admin-only API tester.</div>
      </div>

      <div className="masterPanel">
        <div className="masterTopBar">
          <div className="masterTopTitle">API & Method</div>
          <div className="masterControls">
            <select value={apiId} onChange={onApiChange} className="masterSelect">
              {API_OPTIONS.map((opt) => (
                <option key={opt.id} value={opt.id}>
                  {opt.label}
                </option>
              ))}
            </select>
            <select value={method} onChange={onMethodChange} className="masterSelect">
              {(selected?.methods || []).map((m) => (
                <option key={m} value={m}>
                  {m}
                </option>
              ))}
            </select>
            <button type="button" className="masterGhostBtn" onClick={handleCopyApi}>
              Copy API
            </button>
            <button type="button" className="masterRunBtn" onClick={handleExecute} disabled={loading}>
              Run
            </button>
          </div>
        </div>

        <div className="masterGrid">
          <div className="masterInputPane">
            <div className="masterPaneTitle">Inputs</div>
            <div className="masterInputs">
              {displayInputs.length === 0 && (
                <div className="masterEmpty masterFieldFull">No inputs required.</div>
              )}
              {displayInputs.map((item) => (
                <label key={`${item.in}-${item.name}`} className="masterField">
                  <span>
                    {item.name} <em>({item.in})</em>
                  </span>
                  {getOptionsForInput(item.name).length > 0 ? (
                    <>
                      <input
                        list={`master-${item.name}-list`}
                        value={inputs[item.name] || ""}
                        onChange={onInputChange(item.name)}
                      />
                      <datalist id={`master-${item.name}-list`}>
                        {getOptionsForInput(item.name).map((opt) => (
                          <option
                            key={opt.id}
                            value={opt.id}
                            label={opt.address ? `${opt.name} - ${opt.address}` : opt.name}
                          />
                        ))}
                      </datalist>
                    </>
                  ) : (
                    <input value={inputs[item.name] || ""} onChange={onInputChange(item.name)} />
                  )}
                </label>
              ))}
              <label className="masterField masterFieldTall masterFieldFull">
                <span>Body (JSON)</span>
                <textarea
                  value={bodyText}
                  onChange={(e) => setBodyText(e.target.value)}
                  placeholder='{"key":"value"}'
                />
              </label>
            </div>
          </div>

          <div className="masterOutputPane">
            <div className="masterPaneTitle">Output</div>
            <pre className="masterOutput">{output || "Result output will appear here."}</pre>
          </div>
        </div>
      </div>
    </div>
  );
}
