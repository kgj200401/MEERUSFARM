import { useMemo, useState, useEffect, useRef } from "react"; // Added useRef
import "./faqpage.css";
import {
  createChatSession,
  deleteChatSession,
  fetchChatMessages,
  fetchChatSessions,
  sendChatMessage,
  fetchFaqCategory,
} from "../../lib/dataApi";
import {
  LayoutGrid,
  Bot,
  AlertCircle,
  UploadCloud,
  Send,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Plus,
  Trash2,
  Search,
} from "lucide-react";

const FAQ_TABS = [
  {
    key: "dashboard",
    label: "대시보드",
    faqs: [
      {
        id: "dash-1",
        q: "대시보드에서 어떤 정보를 확인할 수 있나요?",
        a: "실시간 환경 센서 데이터, 위험 지수, 최근 작업 로그, 섹터별 상태를 확인할 수 있습니다.",
      },
      {
        id: "dash-2",
        q: "위험 지수는 어떻게 계산되나요?",
        a: "최근 24시간 환경 데이터와 병해충 감지 결과를 종합해 위험도를 산정합니다.",
      },
      {
        id: "dash-3",
        q: "그래프가 비어있을 때는 어떻게 해야 하나요?",
        a: "센서 연결 상태를 확인한 후, 데이터 수집 주기 설정을 점검해주세요.",
      },
    ],
  },
  {
    key: "robot",
    label: "로봇",
    faqs: [
      {
        id: "robot-1",
        q: "로봇 순찰 주기는 어디서 설정하나요?",
        a: "로봇 페이지에서 작업 일정 탭을 열어 주기를 설정할 수 있습니다.",
      },
      {
        id: "robot-2",
        q: "로봇이 연결되지 않을 때는 어떻게 하나요?",
        a: "전원 상태와 네트워크 연결을 확인한 뒤 재부팅을 진행해주세요.",
      },
      {
        id: "robot-3",
        q: "배터리 잔량 알림을 받을 수 있나요?",
        a: "설정 메뉴의 알림 섹션에서 배터리 알림을 활성화할 수 있습니다.",
      },
    ],
  },
  {
    key: "issue",
    label: "오류 및 문제",
    faqs: [
      {
        id: "issue-1",
        q: "센서 데이터가 끊기는 현상이 있어요.",
        a: "센서 게이트웨이 연결 상태를 확인하고, 동일 현상 발생 시 로그를 제출해주세요.",
      },
      {
        id: "issue-2",
        q: "페이지 로딩이 느려요.",
        a: "동시 접속이 많을 때 발생할 수 있습니다. 캐시 삭제 후 다시 시도해주세요.",
      },
      {
        id: "issue-3",
        q: "알림이 오지 않아요.",
        a: "계정 알림 설정과 브라우저 알림 권한을 확인해주세요.",
      },
    ],
  },
  {
    key: "update",
    label: "업데이트",
    faqs: [
      {
        id: "update-1",
        q: "업데이트 내역은 어디서 확인하나요?",
        a: "FAQ > 업데이트 탭에서 버전별 변경 사항을 확인할 수 있습니다.",
      },
      {
        id: "update-2",
        q: "업데이트 이후 설정이 초기화됐어요.",
        a: "일부 기능 업데이트로 설정이 초기화될 수 있습니다. 백업 후 적용을 권장합니다.",
      },
      {
        id: "update-3",
        q: "앱을 새로고침해도 최신 버전이 아닙니다.",
        a: "브라우저 캐시를 삭제하거나 강력 새로고침(Ctrl+Shift+R)을 실행해주세요.",
      },
    ],
  },
];

const FAQ_CARDS = [
  {
    key: "dashboard",
    title: "대시 보드 사용 설명",
    desc: "대시 보드 화면 별 버튼과 기능에 대해 자주 질문하는 항목들을 볼 수 있습니다.",
    Icon: LayoutGrid,
  },
  {
    key: "robot",
    title: "로봇 사용 설명",
    desc: "로봇 기능과 작동 방법에 대해 자주 질문하는 항목들을 볼 수 있습니다.",
    Icon: Bot,
  },
  {
    key: "issue",
    title: "오류 및 문제 발생",
    desc: "오류 및 문제가 발생했을 때 자주 질문하는 항목들을 볼 수 있습니다.",
    Icon: AlertCircle,
  },
  {
    key: "update",
    title: "업데이트",
    desc: "업데이트된 로봇 및 대시보드 기능들을 버전 별로 볼 수 있습니다.",
    Icon: UploadCloud,
  },
];

export default function FAQPage() {
  const [activeTab, setActiveTab] = useState("dashboard");
  const [openId, setOpenId] = useState("dash-1");
  const [viewMode, setViewMode] = useState("CATEGORY");
  const [chatMode, setChatMode] = useState(false);
  const [faqTabs, setFaqTabs] = useState(FAQ_TABS);
  const [showHistory, setShowHistory] = useState(false);
  const [inputValue, setInputValue] = useState("");
  const [messages, setMessages] = useState([]);
  const [chatSessions, setChatSessions] = useState([]);
  const [activeSessionId, setActiveSessionId] = useState(null);
  const [loadingChat, setLoadingChat] = useState(false);
  const messagesEndRef = useRef(null); // Added for auto-scrolling

  const active = useMemo(
    () => faqTabs.find((tab) => tab.key === activeTab) || faqTabs[0],
    [activeTab, faqTabs]
  );

  const onTabChange = (key) => {
    const next = faqTabs.find((tab) => tab.key === key) || faqTabs[0];
    setActiveTab(next.key);
    setOpenId(next.faqs[0]?.id || "");
  };

  const formatTime = (value) => {
    if (!value) return "";
    const d = new Date(value);
    if (Number.isNaN(d.getTime())) return "";
    return d.toLocaleTimeString("ko-KR", { hour: "2-digit", minute: "2-digit" });
  };

  const formatDate = (value) => {
    if (!value) return "";
    const d = new Date(value);
    if (Number.isNaN(d.getTime())) return "";
    return d.toLocaleDateString("ko-KR");
  };

  const loadSessions = async () => {
    try {
      const res = await fetchChatSessions({ page: 1, size: 50 });
      const sessions = res?.sessions || [];
      setChatSessions(sessions);
      return sessions;
    } catch {
      setChatSessions([]);
      return [];
    }
  };

  const loadMessages = async (sessionId) => {
    if (!sessionId) return;
    try {
      const res = await fetchChatMessages(sessionId, { page: 1, size: 100 });
      const list = res?.messages || [];
      setMessages(
        list.map((msg) => ({
          id: msg.messageId || msg.id,
          role: msg.role,
          text: msg.content,
          time: formatTime(msg.created_at || msg.createdAt),
        }))
      );
      scrollToBottom(); // Scroll after loading messages
    } catch {
      setMessages([]);
    }
  };

  const startNewChat = async () => {
    try {
      const created = await createChatSession({ title: "FAQ Chat", channel: "web" });
      const sessionId = created?.sessionId || created?.session?.sessionId;
      setActiveSessionId(sessionId);
      setMessages([]);
      await loadSessions();
    } catch (error) {
      console.error("Error creating new chat session:", error);
      // Optionally show a user-facing error
    }
  };

  const handleDeleteSession = async (sessionId) => {
    if (!sessionId) return;
    try {
      await deleteChatSession(sessionId);
      if (sessionId === activeSessionId) {
        setActiveSessionId(null);
        setMessages([]);
      }
      await loadSessions();
    } catch (error) {
      console.error("Error deleting chat session:", error);
      // Optionally show a user-facing error
    }
  };

  const pushNewMessage = (msg) => {
    if (!msg) return;
    setMessages((prev) => [
      ...prev,
      {
        id: msg.messageId || `${msg.role}-${Date.now()}`,
        role: msg.role,
        text: msg.content,
        time: formatTime(msg.created_at || msg.createdAt),
      },
    ]);
  };

  const replaceMessage = (oldMsgId, newMsgContent, newMsgTime) => {
    setMessages((prev) =>
      prev.map((msg) =>
        (msg.id === oldMsgId || (msg.text === "요청을 처리 중입니다. 잠시만 기다려 주세요." && msg.role === "assistant"))
          ? { ...msg, text: newMsgContent, time: newMsgTime || formatTime(new Date()) }
          : msg
      )
    );
  };
  
  const sendMessageLogic = async (textToSend, sessionId) => {
    if (!textToSend.trim()) return;
    setLoadingChat(true);

    const userMsgId = `user-${Date.now()}`;
    setMessages((prev) => [...prev, {
        id: userMsgId,
        role: "user",
        text: textToSend,
        time: formatTime(new Date()),
    }]);
    setInputValue("");
    scrollToBottom(); // Scroll to bottom after user message

    try {
      let currentSessionId = sessionId;
      if (!currentSessionId) {
        const created = await createChatSession({ title: "FAQ Chat", channel: "web" });
        currentSessionId = created?.sessionId || created?.session?.sessionId;
        setActiveSessionId(currentSessionId);
        await loadSessions();
      }

      const res = await sendChatMessage(currentSessionId, textToSend);
      
      let assistantInitialMsgId = null;
      if (res?.assistantMessage) {
        assistantInitialMsgId = res.assistantMessage.messageId || `bot-${Date.now()}`;
        setMessages((prev) => [
          ...prev,
          {
            id: assistantInitialMsgId,
            role: res.assistantMessage.role,
            text: res.assistantMessage.content,
            time: formatTime(res.assistantMessage.created_at || res.assistantMessage.createdAt),
          },
        ]);
        scrollToBottom(); // Scroll to bottom after bot message
      }

      if (res?.assistantMessage?.content === "요청을 처리 중입니다. 잠시만 기다려 주세요.") {
        const pollForResponse = async () => {
          let finalResponseReceived = false;
          let attempts = 0;
          const maxAttempts = 30; // Max 30 attempts, 2s interval = 1 minute total
          const pollInterval = 2000; // Poll every 2 seconds

          while (!finalResponseReceived && attempts < maxAttempts) {
            attempts++;
            await new Promise((resolve) => setTimeout(resolve, pollInterval));

            const currentMessagesRes = await fetchChatMessages(currentSessionId, { page: 1, size: 100 });
            const currentMessages = currentMessagesRes?.messages || [];
            
            // Find the latest assistant message that is NOT the processing message
            const latestAssistantMessage = currentMessages.find(
                (msg) => msg.role === "assistant" && msg.content !== "요청을 처리 중입니다. 잠시만 기다려 주세요."
            );

            if (latestAssistantMessage && latestAssistantMessage.messageId !== assistantInitialMsgId) {
              finalResponseReceived = true;
              replaceMessage(assistantInitialMsgId, latestAssistantMessage.content, formatTime(latestAssistantMessage.created_at || latestAssistantMessage.createdAt));
              scrollToBottom(); // Scroll after final bot message
            }
          }

          if (!finalResponseReceived) {
            replaceMessage(assistantInitialMsgId, "답변을 가져오는 데 실패했습니다. 다시 시도해주세요.", formatTime(new Date()));
            scrollToBottom(); // Scroll after error message
          }
          setLoadingChat(false);
        };
        pollForResponse();
      } else {
        // If initial assistant message was not processing, then it's the final answer
        setLoadingChat(false);
      }

    } catch (error) {
      console.error("Error sending message:", error);
      setMessages((prev) => [
        ...prev,
        {
          id: `error-${Date.now()}`,
          role: "bot",
          text: "메시지 전송에 실패했습니다. 다시 시도해주세요.",
          time: formatTime(new Date()),
        },
      ]);
      setLoadingChat(false);
    }
  };

  const sendMessage = () => {
    sendMessageLogic(inputValue, activeSessionId);
  };

  const sendMessageAndTransition = async (initialMessage) => {
    setChatMode(true);
    setShowHistory(false);
    // inputValue is already set by onChange in the input field
    // Need to wait for useEffect to set activeSessionId first, then call sendMessageLogic
    // A simpler way is to handle initial message sending directly here
    if (initialMessage.trim()) {
        const text = initialMessage.trim();
        setInputValue(text); // Ensure inputValue is updated for sendMessageLogic
        // The sendMessageLogic will be called by the useEffect below for chatMode
        // after the session is established or loaded.
    }
  };

  useEffect(() => {
    if (!chatMode) return;
    const init = async () => {
      let currentSessionId = activeSessionId;
      if (!currentSessionId) {
        const sessions = await loadSessions();
        const latest = sessions?.[0];
        if (latest?.sessionId || latest?.id) {
          currentSessionId = latest.sessionId || latest.id;
        }
      }

      if (currentSessionId) {
        setActiveSessionId(currentSessionId);
        await loadMessages(currentSessionId);
        // If there was an initial message from faqHeroSearch, send it now
        if (inputValue.trim() && messages.length === 0) {
            sendMessageLogic(inputValue, currentSessionId);
        }
      } else {
        // No existing session, start a new one and send initial message if available
        const created = await createChatSession({ title: "FAQ Chat", channel: "web" });
        const newSessionId = created?.sessionId || created?.session?.sessionId;
        setActiveSessionId(newSessionId);
        await loadSessions();
        if (inputValue.trim()) {
            sendMessageLogic(inputValue, newSessionId);
        }
      }
    };
    init();
  }, [chatMode]); // Re-run when chatMode changes

  useEffect(() => {
    const loadFaqs = async () => {
      try {
        const tabs = await Promise.all(
          FAQ_TABS.map(async (tab) => {
            const res = await fetchFaqCategory(tab.key, { page: 1, size: 50 });
            const faqs = (res?.faqs || []).map((item) => ({
              id: `${tab.key}-${item.faqId || item.id}`,
              q: item.question,
              a: item.answer,
            }));
            return { ...tab, faqs: faqs.length ? faqs : tab.faqs };
          })
        );
        setFaqTabs(tabs);
      } catch {
        setFaqTabs(FAQ_TABS);
      }
    };
    loadFaqs();
  }, []);

  // Auto-scroll to bottom of chat messages
  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);


  return (
    <div className="faqPage">
      {chatMode ? (
        <div className="faqChatFull">
          <div className={`faqChatWrap full ${showHistory ? "showHistory" : ""}`}>
            {showHistory && (
              <div
                className="faqHistoryOverlay"
                onClick={() => setShowHistory(false)}
                role="presentation"
              >
                <aside className="faqHistory" onClick={(e) => e.stopPropagation()}>
                  <div className="faqHistoryTop">
                    <button
                      type="button"
                      className="faqHistoryToggle"
                      onClick={() => setShowHistory(false)}
                    >
                      <ChevronLeft size={16} />
                    </button>
                    <div className="faqHistoryTabs">
                  <button
                    type="button"
                    className="faqHistoryTab"
                    onClick={() => {
                      setChatMode(false);
                      setViewMode("CATEGORY");
                          setShowHistory(false);
                        }}
                      >
                        FAQ
                      </button>
                      <button type="button" className="faqHistoryTab active">Chatbot</button>
                    </div>
                  </div>

                  <div className="faqHistorySearch">
                    <Search size={14} />
                    <input type="text" placeholder="채팅 검색" />
                    <button type="button" className="faqHistoryFilter">≡</button>
                  </div>

                  <div className="faqHistoryTitle">채팅 기록</div>
                  <div className="faqHistoryList">
                    {chatSessions.map((session) => (
                      <button
                        type="button"
                        className="faqHistoryItem"
                        key={`h-${session.sessionId || session.id}`}
                        onClick={() => {
                          const id = session.sessionId || session.id;
                          setActiveSessionId(id);
                          loadMessages(id);
                          setShowHistory(false);
                        }}
                      >
                        <div className="faqHistoryIcon" />
                        <div>
                          <div className="faqHistoryName">
                            {session.title || `채팅 ${session.sessionId || session.id}`}
                          </div>
                          <div className="faqHistoryDate">{formatDate(session.created_at || session.createdAt)}</div>
                        </div>
                      </button>
                    ))}
                  </div>

                  <button type="button" className="faqHistoryNew" onClick={startNewChat}>
                    새 채팅
                  </button>
                </aside>
              </div>
            )}

            <div className="faqChatPanel">
              <div className="faqChatHeader">
                <button
                  type="button"
                  className="faqHistoryToggle"
                  onClick={() => setShowHistory((v) => !v)}
                >
                  <ChevronRight size={16} />
                </button>
                <div className="faqChatActions">
                  <button type="button" className="faqChatNew" onClick={startNewChat}>
                    <Plus size={16} />
                    새 채팅
                  </button>
                  <button type="button" className="faqChatTrash" onClick={() => handleDeleteSession(activeSessionId)}>
                    <Trash2 size={18} />
                  </button>
                </div>
              </div>

              <div className="faqChatMessages">
                {messages.map((msg) => (
                  <div
                    key={msg.id}
                    className={`faqChatBubble ${msg.role === "user" ? "user" : "bot"}`}
                  >
                    <p>{msg.text}</p>
                    <div className="faqChatMeta">{msg.time}</div>
                  </div>
                ))}
                <div ref={messagesEndRef} /> {/* For auto-scrolling */}
              </div>

              <div className="faqChatInput">
                <input
                  type="text"
                  placeholder="여기에 입력해주세요."
                  value={inputValue}
                  onChange={(e) => setInputValue(e.target.value)}
                  onKeyDown={(e) => { // Added onKeyDown for Enter key
                    if (e.key === "Enter" && inputValue.trim()) {
                      sendMessage();
                    }
                  }}
                  disabled={loadingChat} // Disable input while loading
                />
                <button type="button" className="faqChatSend" onClick={sendMessage} disabled={loadingChat}>
                  <Send size={16} />
                  보내기
                </button>
              </div>
            </div>
          </div>
        </div>
      ) : (
        <div className="faqLayout">
        <div className="faqLeft">
          {viewMode === "CATEGORY" ? (
            <div className="faqCardGrid">
              {FAQ_CARDS.map(({ key, title, desc, Icon }) => (
                <button
                  key={key}
                  type="button"
                  className={`faqInfoCard ${activeTab === key ? "active" : ""}`}
                  onClick={() => {
                    onTabChange(key);
                    setViewMode("FAQ");
                    setChatMode(false);
                  }}
                >
                  <div className="faqCardIcon">
                    <Icon size={26} />
                  </div>
                  <div className="faqCardTitle">{title}</div>
                  <div className="faqCardDesc">{desc}</div>
                </button>
              ))}
            </div>
          ) : (
            <div className="faqPanel">
              <div className="faqPanelHeader">
                <button
                  type="button"
                  className="faqBackBtn"
                  onClick={() => setViewMode("CATEGORY")}
                >
                  <ChevronLeft size={18} />
                </button>

                <div className="faqTabs">
                  {FAQ_TABS.map((tab) => (
                    <button
                      key={tab.key}
                      type="button"
                      className={`faqTab ${activeTab === tab.key ? "active" : ""}`}
                      onClick={() => onTabChange(tab.key)}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="faqList">
                {active.faqs.map((faq) => {
                  const isOpen = faq.id === openId;
                  return (
                    <button
                      key={faq.id}
                      type="button"
                      className={`faqItem ${isOpen ? "open" : ""}`}
                      onClick={() => setOpenId(isOpen ? "" : faq.id)}
                    >
                      <div className="faqQuestion">
                        <span>{faq.q}</span>
                        <ChevronDown size={18} className={`faqChev ${isOpen ? "rot" : ""}`} />
                      </div>
                      {isOpen && <div className="faqAnswer">{faq.a}</div>}
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        <div className="faqRight">
          {chatMode ? (
            <div className={`faqChatWrap ${showHistory ? "showHistory" : ""}`}>
              {showHistory && (
                <div
                  className="faqHistoryOverlay"
                  onClick={() => setShowHistory(false)}
                  role="presentation"
                >
                  <aside className="faqHistory" onClick={(e) => e.stopPropagation()}>
                    <div className="faqHistoryTop">
                      <button
                        type="button"
                        className="faqHistoryToggle"
                        onClick={() => setShowHistory(false)}
                      >
                        <ChevronLeft size={16} />
                      </button>
                      <div className="faqHistoryTabs">
                        <button
                          type="button"
                          className="faqHistoryTab"
                          onClick={() => {
                            setChatMode(false);
                            setViewMode("CATEGORY");
                            setShowHistory(false);
                          }}
                        >
                          FAQ
                        </button>
                        <button type="button" className="faqHistoryTab active">Chatbot</button>
                      </div>
                    </div>

                    <div className="faqHistorySearch">
                      <Search size={14} />
                      <input type="text" placeholder="채팅 검색" />
                      <button type="button" className="faqHistoryFilter">≡</button>
                    </div>

                    <div className="faqHistoryTitle">채팅 기록</div>
                    <div className="faqHistoryList">
                      {Array.from({ length: 6 }).map((_, idx) => (
                        <button type="button" className="faqHistoryItem" key={`h-${idx}`}>
                          <div className="faqHistoryIcon" />
                          <div>
                            <div className="faqHistoryName">딸기 병해충 분석</div>
                            <div className="faqHistoryDate">2026년 1월 21일</div>
                          </div>
                        </button>
                      ))}
                    </div>

                    <button type="button" className="faqHistoryNew" onClick={startNewChat}>
                      새 채팅
                    </button>
                  </aside>
                </div>
              )}

              <div className="faqChatPanel">
                <div className="faqChatHeader">
                  <button
                    type="button"
                    className="faqHistoryToggle"
                    onClick={() => setShowHistory((v) => !v)}
                  >
                    <ChevronRight size={16} />
                  </button>
                  <div className="faqChatActions">
                    <button type="button" className="faqChatNew" onClick={startNewChat}>
                      <Plus size={16} />
                      새 채팅
                    </button>
                    <button type="button" className="faqChatTrash" onClick={() => handleDeleteSession(activeSessionId)}>
                      <Trash2 size={18} />
                    </button>
                  </div>
                </div>

                <div className="faqChatMessages">
                  {messages.map((msg) => (
                    <div
                      key={msg.id}
                      className={`faqChatBubble ${msg.role === "user" ? "user" : "bot"}`}
                    >
                      <p>{msg.text}</p>
                      <div className="faqChatMeta">{msg.time}</div>
                    </div>
                  ))}
                  <div ref={messagesEndRef} /> {/* For auto-scrolling */}
                </div>

                <div className="faqChatInput">
                  <input
                    type="text"
                    placeholder="여기에 입력해주세요."
                    value={inputValue}
                    onChange={(e) => setInputValue(e.target.value)}
                    onKeyDown={(e) => { // Added onKeyDown for Enter key
                      if (e.key === "Enter" && inputValue.trim()) {
                        sendMessage();
                      }
                    }}
                    disabled={loadingChat} // Disable input while loading
                  />
                  <button type="button" className="faqChatSend" onClick={sendMessage} disabled={loadingChat}>
                    <Send size={16} />
                    보내기
                  </button>
                </div>
              </div>
            </div>
          ) : (
            <div className="faqHero">
              <div className="faqHeroCard">
                <div className="faqHeroTitle">무엇을 도와드릴까요?</div>
                <div className="faqHeroSub">스마트팜에 대해 궁금한 점을 물어보세요.</div>
                <div className="faqHeroSearch">
                  <input
                    type="text"
                    placeholder="지금 바로 물어보기"
                    value={inputValue}
                    onChange={(e) => setInputValue(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        sendMessageAndTransition(inputValue);
                      }
                    }}
                  />
                  <button
                    type="button"
                    className="faqHeroSend"
                    onClick={() => sendMessageAndTransition(inputValue)}
                    disabled={loadingChat}
                  >
                    <Send size={18} />
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
      )}
    </div>
  );
}