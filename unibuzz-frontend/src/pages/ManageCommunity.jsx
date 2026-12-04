import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Pencil, Shield, Trash2, Users } from "lucide-react";
import PageHeader from "../components/common/PageHeader";
import Button from "../components/common/Button";
import Modal from "../components/common/Modal";
import { api } from "../lib/api";

const iconColors = ["#FF7A00", "#3B82F6", "#22C55E"];

export default function ManageCommunity() {
  const navigate = useNavigate();
  const [communities, setCommunities] = useState([]);
  const [editId, setEditId] = useState(null);
  const [editForm, setEditForm] = useState({ description: "", category: "Other", privacy: "public" });
  const [requestsOpen, setRequestsOpen] = useState(false);
  const [requestCommunity, setRequestCommunity] = useState(null);
  const [requests, setRequests] = useState([]);
  const [requestError, setRequestError] = useState("");
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const loadCommunities = () => api("/communities/mine").then((result) => setCommunities(result.data));
  useEffect(() => {
    loadCommunities().catch((err) => setError(err.message)).finally(() => setLoading(false));
  }, []);

  const saveEdit = async (event) => {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      await api(`/communities/${editId}`, { method: "PATCH", body: editForm });
      setEditId(null);
      await loadCommunities();
    } catch (err) { setError(err.message); }
    finally { setBusy(false); }
  };

  const removeCommunity = async (id) => {
    if (!window.confirm("Delete this community? This cannot be undone.")) return;
    setBusy(true);
    setError("");
    try {
      await api(`/communities/${id}`, { method: "DELETE" });
      setCommunities((items) => items.filter((item) => item.id !== id));
    } catch (err) { setError(err.message); }
    finally { setBusy(false); }
  };

  const openRequests = async (community) => {
    setError("");
    setRequestError("");
    setRequestCommunity(community);
    setRequestsOpen(true);
    try {
      const result = await api(`/communities/${community.id}/requests`);
      setRequests(result.data);
    } catch (err) { setRequestError(err.message); }
  };

  const reviewRequest = async (requestUserId, approved) => {
    setRequestError("");
    try {
      await api(`/communities/${requestCommunity.id}/requests/${requestUserId}`, { method: "PATCH", body: { approved } });
      setRequests((items) => items.filter((request) => request.user?._id !== requestUserId));
      await loadCommunities();
    } catch (err) { setRequestError(err.message); }
  };

  return (
    <div>
      <PageHeader title="Manage Community" subtitle="Communities you own or moderate." action={<Button variant="secondary" onClick={() => navigate("/communities/create")}>New Community</Button>} />
      {error && <p role="alert" className="mb-4 text-sm text-red-400">{error}</p>}
      {loading ? <p className="py-10 text-center text-muted-400">Loading your communities...</p> : <div className="space-y-3">
        {communities.map((community, index) => (
          <div key={community.id} className="bg-card-900 border border-line-800 rounded-xl p-4">
            <div className="flex flex-col sm:flex-row sm:items-center gap-4">
              <div className="flex items-center gap-3 flex-1 min-w-0">
                <span className="w-12 h-12 rounded-xl flex items-center justify-center shrink-0 font-bold text-lg" style={{ backgroundColor: `${iconColors[index % iconColors.length]}25`, color: iconColors[index % iconColors.length] }}>{community.name.slice(0, 1)}</span>
                <div className="min-w-0">
                  <h3 className="font-bold text-ink-0 truncate">{community.name}</h3>
                  <span className="flex items-center gap-1 text-xs text-muted-400"><Users size={12} />{community.memberCount} members · {community.category}</span>
                </div>
              </div>
              <div className="flex items-center gap-2 flex-wrap">
                <button onClick={() => { setEditId(community.id); setEditForm({ description: community.description, category: community.category, privacy: community.privacy }); }} className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-muted-300 bg-card-800 border border-line-700 hover:text-ink-0"><Pencil size={13} /> Edit</button>
                <button onClick={() => openRequests(community)} className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-muted-300 bg-card-800 border border-line-700 hover:text-ink-0"><Users size={13} /> Requests</button>
                <button disabled title="Moderation tools are not available in the current API" className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-muted-500 bg-card-800 border border-line-700 opacity-60"><Shield size={13} /> Moderation</button>
                <button disabled={busy} onClick={() => removeCommunity(community.id)} className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-red-400 bg-red-500/10 border border-red-500/30 hover:bg-red-500/20"><Trash2 size={13} /> Delete</button>
              </div>
            </div>
            {editId === community.id && <form onSubmit={saveEdit} className="mt-4 border-t border-line-800 pt-4 space-y-3">
              <textarea required maxLength={500} value={editForm.description} onChange={(event) => setEditForm({ ...editForm, description: event.target.value })} className="w-full bg-card-800 border border-line-700 rounded-lg px-3 py-2 text-sm text-ink-0" aria-label="Description" />
              <div className="flex flex-wrap items-center gap-2">
                <select value={editForm.category} onChange={(event) => setEditForm({ ...editForm, category: event.target.value })} className="bg-card-800 border border-line-700 rounded-lg px-3 py-2 text-sm text-ink-0">{["Tech", "Careers", "Campus", "Sports", "Arts", "Other"].map((category) => <option key={category}>{category}</option>)}</select>
                <select value={editForm.privacy} onChange={(event) => setEditForm({ ...editForm, privacy: event.target.value })} className="bg-card-800 border border-line-700 rounded-lg px-3 py-2 text-sm text-ink-0"><option value="public">Public</option><option value="private">Private</option></select>
                <Button type="submit" size="sm" disabled={busy}>{busy ? "Saving..." : "Save"}</Button>
                <Button type="button" size="sm" variant="secondary" onClick={() => setEditId(null)}>Cancel</Button>
              </div>
            </form>}
          </div>
        ))}
        {communities.length === 0 && <div className="text-center py-16 text-muted-400"><p className="font-semibold text-ink-100 mb-1">No communities yet</p><p className="text-sm mb-4">Create one to start building your own space.</p><Button onClick={() => navigate("/communities/create")}>Create Community</Button></div>}
      </div>}
      <Modal open={requestsOpen} onClose={() => { setRequestsOpen(false); setRequestError(""); }} title={`Join requests · ${requestCommunity?.name || "Community"}`}>
        <div className="space-y-3">{requestError && <p role="alert" className="text-sm text-red-400">{requestError}</p>}{requests.length === 0 ? <p className="text-sm text-muted-400">No pending requests.</p> : requests.map((request) => <div key={request.user?._id} className="flex items-center justify-between gap-3 rounded-lg bg-card-800 p-3"><div><p className="text-sm font-semibold text-ink-0">{request.user?.name}</p><p className="text-xs text-muted-400">@{request.user?.username}</p></div><div className="flex gap-2"><Button size="sm" onClick={() => reviewRequest(request.user._id, true)}>Approve</Button><Button size="sm" variant="secondary" onClick={() => reviewRequest(request.user._id, false)}>Decline</Button></div></div>)}</div>
      </Modal>
    </div>
  );
}
