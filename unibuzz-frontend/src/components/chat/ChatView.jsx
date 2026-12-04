import { useEffect, useMemo, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { io } from "socket.io-client";
import { Search, Send, Hash, Users } from "lucide-react";
import Avatar from "../common/Avatar";
import Button from "../common/Button";
import Modal from "../common/Modal";
import { api, getAuthToken, getSocketUrl } from "../../lib/api";
import { useAuth } from "../../auth/useAuth";

const idOf = (value) => String(value?._id || value?.id || value || "");
const normalizeConversation = (conversation, userId) => {
  const participants = conversation.participants || [];
  const other = participants.find((participant) => idOf(participant) !== String(userId));
  return {
    ...conversation,
    id: idOf(conversation),
    name: conversation.type === "dm" ? (other?.name || conversation.name || "Direct message") : (conversation.name || "Group chat"),
    avatar: conversation.type === "dm" ? other?.avatar : null,
    lastMessage: conversation.lastMessage,
  };
};

function timeLabel(value) {
  return value ? new Date(value).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }) : "";
}

export default function ChatView({ type }) {
  const { user } = useAuth();
  const [searchParams] = useSearchParams();
  const requestedId = searchParams.get("conversationId");
  const [conversations, setConversations] = useState([]);
  const [active, setActive] = useState(null);
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const [search, setSearch] = useState("");
  const [userMatches, setUserMatches] = useState([]);
  const [groupOpen, setGroupOpen] = useState(false);
  const [groupName, setGroupName] = useState("");
  const [groupSearch, setGroupSearch] = useState("");
  const [groupMatches, setGroupMatches] = useState([]);
  const [groupUsers, setGroupUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [creatingGroup, setCreatingGroup] = useState(false);
  const [error, setError] = useState("");
  const [modalError, setModalError] = useState("");
  const [socketStatus, setSocketStatus] = useState("connecting");
  const socketRef = useRef(null);
  const activeIdRef = useRef(null);
  const messagesEndRef = useRef(null);
  activeIdRef.current = active?.id || null;

  const filteredConversations = useMemo(() => conversations.filter((conversation) => conversation.name.toLowerCase().includes(search.toLowerCase())), [conversations, search]);

  useEffect(() => {
    let activeRequest = true;
    api(`/chat/conversations?type=${type}`)
      .then((result) => {
        if (!activeRequest) return;
        const items = result.data.map((item) => normalizeConversation(item, user?._id));
        setConversations(items);
        const selected = items.find((item) => item.id === requestedId) || items[0] || null;
        setActive(selected);
      })
      .catch((err) => { if (activeRequest) setError(err.message); })
      .finally(() => { if (activeRequest) setLoading(false); });
    return () => { activeRequest = false; };
  }, [type, user?._id, requestedId]);

  useEffect(() => {
    let socket;
    try {
      const token = getAuthToken();
      socket = io(getSocketUrl(), {
        withCredentials: true,
        auth: token ? { token } : undefined,
        autoConnect: true,
      });
    } catch (err) {
      setSocketStatus("disconnected");
      setError(err.message || "Chat connection is not configured.");
      return undefined;
    }
    socketRef.current = socket;
    socket.on("connect", () => { setSocketStatus("connected"); setError(""); });
    socket.on("disconnect", () => setSocketStatus("disconnected"));
    socket.on("connect_error", (err) => { setSocketStatus("disconnected"); setError(err.message || "Chat connection failed"); });
    socket.on("message:new", (message) => {
      const conversationId = idOf(message.conversation);
      if (conversationId !== activeIdRef.current) return;
      setMessages((current) => current.some((item) => idOf(item) === idOf(message)) ? current : [...current, message]);
      setConversations((current) => current.map((item) => item.id === conversationId ? { ...item, lastMessage: message, updatedAt: message.createdAt } : item).sort((a, b) => new Date(b.updatedAt) - new Date(a.updatedAt)));
    });
    return () => { socket.disconnect(); socketRef.current = null; };
  }, []);

  useEffect(() => {
    const activeConversationId = active?.id;
    if (!activeConversationId) { setMessages([]); return; }
    let activeRequest = true;
    setMessages([]);
    api(`/chat/conversations/${activeConversationId}/messages`)
      .then((result) => { if (activeRequest) setMessages(result.data); })
      .catch((err) => { if (activeRequest) setError(err.message); });
    const socket = socketRef.current;
    if (socket?.connected) socket.emit("join_conversation", { conversationId: activeConversationId });
    return () => {
      activeRequest = false;
      if (socket?.connected) socket.emit("leave_conversation", { conversationId: activeConversationId });
    };
  }, [active?.id, socketStatus]);

  useEffect(() => {
    if (type !== "dm" || search.trim().length < 2) { setUserMatches([]); return; }
    let activeRequest = true;
    const timeout = setTimeout(() => api(`/search?q=${encodeURIComponent(search.trim())}`)
      .then((result) => { if (activeRequest) setUserMatches(result.data.users.filter((match) => idOf(match) !== String(user?._id))); })
      .catch(() => { if (activeRequest) setUserMatches([]); }), 250);
    return () => { activeRequest = false; clearTimeout(timeout); };
  }, [search, type, user?._id]);

  useEffect(() => {
    if (!groupOpen || groupSearch.trim().length < 2) { setGroupMatches([]); return; }
    let activeRequest = true;
    const timeout = setTimeout(() => api(`/search?q=${encodeURIComponent(groupSearch.trim())}`)
      .then((result) => { if (activeRequest) setGroupMatches(result.data.users.filter((match) => idOf(match) !== String(user?._id) && !groupUsers.some((item) => idOf(item) === idOf(match)))); })
      .catch(() => { if (activeRequest) setGroupMatches([]); }), 250);
    return () => { activeRequest = false; clearTimeout(timeout); };
  }, [groupOpen, groupSearch, groupUsers, user?._id]);

  useEffect(() => { messagesEndRef.current?.scrollIntoView({ behavior: "smooth" }); }, [messages]);

  const startDM = async (match) => {
    setError("");
    try {
      const result = await api("/chat/conversations/dm", { method: "POST", body: { userId: idOf(match) } });
      const conversation = normalizeConversation(result.data, user?._id);
      setConversations((items) => [conversation, ...items.filter((item) => item.id !== conversation.id)]);
      setActive(conversation);
      setSearch("");
      setUserMatches([]);
    } catch (err) { setError(err.message); }
  };

  const createGroup = async (event) => {
    event.preventDefault();
    if (creatingGroup) return;
    setModalError("");
    if (!groupName.trim()) {
      setModalError("Group name is required.");
      return;
    }
    setCreatingGroup(true);
    try {
      const result = await api("/chat/conversations/group", { method: "POST", body: { name: groupName.trim(), participantIds: groupUsers.map(idOf) } });
      const conversation = normalizeConversation(result.data, user?._id);
      setConversations((items) => [conversation, ...items]);
      setActive(conversation);
      setGroupOpen(false); setGroupName(""); setGroupSearch(""); setGroupUsers([]); setModalError("");
    } catch (err) { setModalError(err.message); }
    finally { setCreatingGroup(false); }
  };

  const appendSentMessage = (sentMessage) => {
    const conversationId = idOf(sentMessage.conversation) || active?.id;
    setMessages((items) => items.some((item) => idOf(item) === idOf(sentMessage)) ? items : [...items, sentMessage]);
    setConversations((current) => current
      .map((item) => item.id === conversationId ? { ...item, lastMessage: sentMessage, updatedAt: sentMessage.createdAt } : item)
      .sort((a, b) => new Date(b.updatedAt) - new Date(a.updatedAt)));
  };

  const sendMessage = async (event) => {
    event.preventDefault();
    const text = input.trim();
    if (!text || !active || sending) return;
    setSending(true); setError("");
    const socket = socketRef.current;
    try {
      if (socket?.connected) {
        const sentMessage = await new Promise((resolve, reject) => socket.timeout(5000).emit("send_message", { conversationId: active.id, text }, (timeoutError, result) => {
          if (timeoutError) reject(new Error("Chat server did not acknowledge the message. Check the conversation before retrying."));
          else if (result?.success) resolve(result.data);
          else reject(new Error(result?.message || "Message could not be sent"));
        }));
        appendSentMessage(sentMessage);
      } else {
        const result = await api(`/chat/conversations/${active.id}/messages`, { method: "POST", body: { text } });
        appendSentMessage(result.data);
      }
      setInput("");
    } catch (err) { setError(err.message); }
    finally { setSending(false); }
  };

  return <>
    <div className="bg-card-900 border border-line-800 rounded-xl overflow-hidden flex h-[calc(100vh-9rem)] lg:h-[calc(100vh-7rem)]">
      <div className={`w-full sm:w-72 border-r border-line-800 flex-col ${active ? "hidden sm:flex" : "flex"}`}>
        <div className="p-3.5 border-b border-line-800 space-y-2">
          <div className="relative"><Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-400" /><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search conversations..." className="w-full bg-card-800 border border-line-700 rounded-lg pl-9 pr-3 py-2 text-sm text-ink-0 placeholder:text-muted-400 focus:border-brand-500/60 focus:outline-none" /></div>
          {type === "group" && <Button size="sm" full variant="secondary" icon={Users} onClick={() => { setModalError(""); setGroupOpen(true); }}>New group</Button>}
          {type === "dm" && userMatches.map((match) => <button key={match._id} onClick={() => startDM(match)} className="w-full text-left rounded-lg bg-card-800 p-2.5"><span className="block text-sm font-semibold text-ink-0">{match.name}</span><span className="text-xs text-muted-400">@{match.username} · start conversation</span></button>)}
        </div>
        <div className="flex-1 overflow-y-auto scrollbar-thin">
          {loading && <p className="p-4 text-sm text-muted-400">Loading conversations...</p>}
          {filteredConversations.map((conversation) => <button key={conversation.id} onClick={() => setActive(conversation)} className={`w-full flex items-center gap-3 px-3.5 py-3 text-left transition-colors ${active?.id === conversation.id ? "bg-card-800" : "hover:bg-card-800/60"}`}>
            {conversation.type === "dm" ? <Avatar src={conversation.avatar} size={42} /> : <span className="w-11 h-11 rounded-full bg-card-800 border border-line-700 flex items-center justify-center text-brand-400 shrink-0"><Hash size={18} /></span>}
            <div className="min-w-0 flex-1"><div className="flex items-center justify-between gap-2"><p className="text-sm font-semibold text-ink-0 truncate">{conversation.name}</p><span className="text-[11px] text-muted-400 shrink-0">{timeLabel(conversation.updatedAt)}</span></div><p className="text-xs text-muted-400 truncate">{conversation.lastMessage?.text || (conversation.type === "group" ? "Group conversation" : "Start a conversation")}</p></div>
          </button>)}
          {!loading && filteredConversations.length === 0 && <p className="p-4 text-sm text-muted-400">{type === "dm" ? "Search a student's name to start a DM." : "No group conversations yet."}</p>}
        </div>
      </div>
      <div className={`flex-1 flex-col min-w-0 ${active ? "flex" : "hidden sm:flex"}`}>
        {active ? <>
          <div className="flex items-center gap-3 px-4 py-3.5 border-b border-line-800">
            <button onClick={() => setActive(null)} className="sm:hidden text-muted-400 mr-1" aria-label="Back to conversation list">←</button>
            {active.type === "dm" ? <Avatar src={active.avatar} size={36} /> : <span className="w-9 h-9 rounded-full bg-card-800 border border-line-700 flex items-center justify-center text-brand-400"><Hash size={16} /></span>}
            <div className="min-w-0"><p className="text-sm font-bold text-ink-0 truncate">{active.name}</p><p className="text-[11px] text-muted-400">{socketStatus === "connected" ? "Live chat connected" : "Reconnecting · messages can still be sent"}</p></div>
          </div>
          {error && <p role="alert" className="px-4 pt-2 text-xs text-red-400">{error}</p>}
          <div className="flex-1 overflow-y-auto scrollbar-thin p-4 space-y-3">
            {messages.map((message) => {
              const mine = idOf(message.sender) === String(user?._id);
              return <div key={idOf(message)} className={`flex ${mine ? "justify-end" : "justify-start"}`}><div className={`max-w-[75%] rounded-2xl px-4 py-2.5 text-sm ${mine ? "bg-brand-500 text-white rounded-br-sm" : "bg-card-800 text-ink-100 rounded-bl-sm"}`}>
                {!mine && active.type === "group" && <p className="text-[11px] font-semibold text-brand-300 mb-1">{message.sender?.name || "Student"}</p>}
                <p className="whitespace-pre-wrap break-words">{message.text}</p><p className={`text-[10px] mt-1 ${mine ? "text-white/70" : "text-muted-400"}`}>{timeLabel(message.createdAt)}</p>
              </div></div>;
            })}
            {messages.length === 0 && <p className="text-center text-sm text-muted-400 py-8">No messages yet. Say hello.</p>}
            <div ref={messagesEndRef} />
          </div>
          <form onSubmit={sendMessage} className="flex items-center gap-2 p-3.5 border-t border-line-800"><input value={input} onChange={(event) => setInput(event.target.value)} maxLength={4000} placeholder="Type a message..." className="flex-1 min-w-0 bg-card-800 border border-line-700 rounded-full px-4 py-2.5 text-sm text-ink-0 placeholder:text-muted-400 focus:border-brand-500/60 focus:outline-none" /><button type="submit" disabled={sending || !input.trim()} className="w-10 h-10 rounded-full bg-brand-500 hover:bg-brand-600 flex items-center justify-center text-white transition-colors shrink-0 disabled:opacity-50" aria-label="Send message"><Send size={16} /></button></form>
        </> : <div className="flex-1 grid place-items-center text-sm text-muted-400">Select a conversation to view messages.</div>}
      </div>
    </div>
    <Modal open={groupOpen} onClose={() => { setGroupOpen(false); setModalError(""); }} title="Create a group chat">
      <form onSubmit={createGroup} className="space-y-3">
        {modalError && <p role="alert" className="text-xs text-red-400">{modalError}</p>}
        <input required value={groupName} onChange={(event) => setGroupName(event.target.value)} placeholder="Group name" className="w-full bg-card-800 border border-line-700 rounded-lg px-3 py-2 text-sm text-ink-0" />
        <input value={groupSearch} onChange={(event) => setGroupSearch(event.target.value)} placeholder="Find students to add" className="w-full bg-card-800 border border-line-700 rounded-lg px-3 py-2 text-sm text-ink-0" />
        <div className="space-y-1">{groupMatches.map((match) => <button type="button" key={match._id} onClick={() => setGroupUsers((items) => [...items, match])} className="w-full text-left rounded-lg bg-card-800 p-2 text-sm text-ink-100">{match.name} <span className="text-muted-400">@{match.username}</span></button>)}</div>
        <div className="flex flex-wrap gap-2">{groupUsers.map((member) => <button type="button" key={member._id} onClick={() => setGroupUsers((items) => items.filter((item) => idOf(item) !== idOf(member)))} className="rounded-full bg-brand-500/15 px-3 py-1 text-xs text-brand-300">{member.name} ×</button>)}</div>
        <Button type="submit" full disabled={creatingGroup}>{creatingGroup ? "Creating..." : "Create group"}</Button>
      </form>
    </Modal>
  </>;
}
