import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Search, PlusCircle, Trash2, Pencil } from "lucide-react";
import PageHeader from "../components/common/PageHeader";
import Button from "../components/common/Button";
import Modal from "../components/common/Modal";
import ProductCard from "../components/marketplace/ProductCard";
import { api } from "../lib/api";
import { useAuth } from "../auth/useAuth";

const categories = ["All", "Electronics", "Books", "Furniture", "Cycles", "Accessories", "Other"];
const emptyForm = { title: "", description: "", price: "", category: "Other", condition: "Good", image: "" };

export default function Marketplace() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [category, setCategory] = useState("All");
  const [query, setQuery] = useState("");
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [modalError, setModalError] = useState("");
  const [sellOpen, setSellOpen] = useState(false);
  const [selected, setSelected] = useState(null);
  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState(emptyForm);
  const [editForm, setEditForm] = useState(emptyForm);
  const [submitting, setSubmitting] = useState(false);

  const loadProducts = () => {
    const params = new URLSearchParams();
    if (category !== "All") params.set("category", category);
    if (query.trim()) params.set("search", query.trim());
    return api(`/marketplace?${params}`).then((result) => setProducts(result.data));
  };

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError("");
    const params = new URLSearchParams();
    if (category !== "All") params.set("category", category);
    if (query.trim()) params.set("search", query.trim());
    api(`/marketplace?${params}`)
      .then((result) => { if (active) setProducts(result.data); })
      .catch((err) => { if (active) setError(err.message); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [category, query]);

  const createListing = async (event) => {
    event.preventDefault();
    if (submitting) return;
    setModalError("");
    const price = Number(form.price);
    if (!form.title.trim() || !Number.isFinite(price) || price < 0) {
      setModalError("Enter a valid item title and non-negative price.");
      return;
    }
    setSubmitting(true);
    try {
      await api("/marketplace", { method: "POST", body: { ...form, title: form.title.trim(), description: form.description.trim(), image: form.image.trim(), price } });
      setForm(emptyForm);
      setSellOpen(false);
      await loadProducts();
    } catch (err) { setModalError(err.message); }
    finally { setSubmitting(false); }
  };

  const openDetails = (product) => {
    setSelected(product);
    setEditing(false);
    setModalError("");
    setEditForm({
      title: product.title || "",
      description: product.description || "",
      price: String(product.price ?? ""),
      category: product.category || "Other",
      condition: product.condition || "Good",
      image: product.image || "",
    });
  };

  const saveEdit = async (event) => {
    event.preventDefault();
    if (!selected || submitting) return;
    setModalError("");
    const price = Number(editForm.price);
    if (!editForm.title.trim() || !Number.isFinite(price) || price < 0) {
      setModalError("Enter a valid item title and non-negative price.");
      return;
    }
    setSubmitting(true);
    try {
      const result = await api(`/marketplace/${selected._id}`, {
        method: "PATCH",
        body: { ...editForm, title: editForm.title.trim(), description: editForm.description.trim(), image: editForm.image.trim(), price },
      });
      setSelected({ ...result.data, seller: selected.seller });
      setEditing(false);
      await loadProducts();
    } catch (err) { setModalError(err.message); }
    finally { setSubmitting(false); }
  };

  const markSold = async () => {
    if (!selected || submitting) return;
    setSubmitting(true);
    setModalError("");
    try {
      await api(`/marketplace/${selected._id}`, { method: "PATCH", body: { status: "sold" } });
      setSelected(null);
      await loadProducts();
    } catch (err) { setModalError(err.message); }
    finally { setSubmitting(false); }
  };

  const deleteListing = async () => {
    if (!selected || submitting) return;
    if (!window.confirm("Remove this listing? This cannot be undone.")) return;
    setSubmitting(true);
    setModalError("");
    try {
      await api(`/marketplace/${selected._id}`, { method: "DELETE" });
      setSelected(null);
      await loadProducts();
    } catch (err) { setModalError(err.message); }
    finally { setSubmitting(false); }
  };

  const contactSeller = async (product) => {
    try {
      const result = await api("/chat/conversations/dm", { method: "POST", body: { userId: product.seller._id } });
      navigate(`/dm?conversationId=${result.data._id}`);
    } catch (err) {
      if (selected) setModalError(err.message);
      else setError(err.message);
    }
  };

  const isSelectedMine = Boolean(selected && user?._id && String(selected.seller?._id) === String(user._id));

  return (
    <div>
      <PageHeader title="Marketplace" subtitle="Buy and sell campus-related items with fellow students." action={<Button icon={PlusCircle} className="hidden sm:inline-flex" onClick={() => { setModalError(""); setSellOpen(true); }}>Sell Item</Button>} />
      <div className="flex flex-col sm:flex-row gap-3 mb-6">
        <div className="relative flex-1"><Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-muted-400" /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search marketplace..." className="w-full bg-card-900 border border-line-700 rounded-lg pl-10 pr-4 py-2.5 text-sm text-ink-0 placeholder:text-muted-400 focus:border-brand-500/60 focus:outline-none transition-colors" /></div>
        <Button icon={PlusCircle} className="sm:hidden" onClick={() => { setModalError(""); setSellOpen(true); }}>Sell Item</Button>
      </div>
      <div className="flex items-center gap-2 mb-6 overflow-x-auto scrollbar-none">{categories.map((value) => <button key={value} onClick={() => setCategory(value)} className={`px-3.5 py-2 rounded-lg text-xs font-semibold border shrink-0 transition-colors ${category === value ? "bg-brand-500/15 border-brand-500/50 text-brand-400" : "bg-card-900 border-line-700 text-muted-300 hover:text-ink-0"}`}>{value}</button>)}</div>
      {error && <p role="alert" className="mb-4 text-sm text-red-400">{error}</p>}
      {loading ? <p className="py-12 text-center text-muted-400">Loading listings...</p> : <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">{products.map((product) => <ProductCard key={product._id} product={product} isMine={Boolean(user?._id && String(product.seller?._id) === String(user._id))} onView={openDetails} onContact={contactSeller} />)}</div>}
      {!loading && products.length === 0 && !error && <p className="text-center text-muted-400 py-16">No items match your search.</p>}

      <Modal open={sellOpen} onClose={() => { setSellOpen(false); setModalError(""); }} title="List an item for sale">
        <form onSubmit={createListing} className="space-y-3">
          {modalError && <p role="alert" className="text-sm text-red-400">{modalError}</p>}
          <input required maxLength={120} value={form.title} onChange={(event) => setForm({ ...form, title: event.target.value })} placeholder="Item title" className="w-full bg-card-800 border border-line-700 rounded-lg px-3 py-2 text-sm text-ink-0" />
          <textarea maxLength={1000} value={form.description} onChange={(event) => setForm({ ...form, description: event.target.value })} placeholder="Description" className="w-full bg-card-800 border border-line-700 rounded-lg px-3 py-2 text-sm text-ink-0" />
          <input required type="number" min="0" step="1" value={form.price} onChange={(event) => setForm({ ...form, price: event.target.value })} placeholder="Price (₹)" className="w-full bg-card-800 border border-line-700 rounded-lg px-3 py-2 text-sm text-ink-0" />
          <div className="grid grid-cols-2 gap-3"><select value={form.category} onChange={(event) => setForm({ ...form, category: event.target.value })} className="bg-card-800 border border-line-700 rounded-lg px-3 py-2 text-sm text-ink-0">{categories.slice(1).map((value) => <option key={value}>{value}</option>)}</select><select value={form.condition} onChange={(event) => setForm({ ...form, condition: event.target.value })} className="bg-card-800 border border-line-700 rounded-lg px-3 py-2 text-sm text-ink-0">{["Like New", "Excellent", "Good", "Used"].map((value) => <option key={value}>{value}</option>)}</select></div>
          <input type="url" value={form.image} onChange={(event) => setForm({ ...form, image: event.target.value })} placeholder="Image URL (optional)" className="w-full bg-card-800 border border-line-700 rounded-lg px-3 py-2 text-sm text-ink-0" />
          <Button type="submit" full disabled={submitting}>{submitting ? "Publishing..." : "Publish listing"}</Button>
        </form>
      </Modal>

      <Modal open={Boolean(selected)} onClose={() => { setSelected(null); setEditing(false); setModalError(""); }} title={selected?.title || "Listing details"}>
        {selected && (
          <div className="space-y-3">
            {modalError && <p role="alert" className="text-sm text-red-400">{modalError}</p>}
            {editing ? (
              <form onSubmit={saveEdit} className="space-y-3">
                <input required maxLength={120} value={editForm.title} onChange={(event) => setEditForm({ ...editForm, title: event.target.value })} placeholder="Item title" className="w-full bg-card-800 border border-line-700 rounded-lg px-3 py-2 text-sm text-ink-0" />
                <textarea maxLength={1000} value={editForm.description} onChange={(event) => setEditForm({ ...editForm, description: event.target.value })} placeholder="Description" className="w-full bg-card-800 border border-line-700 rounded-lg px-3 py-2 text-sm text-ink-0" />
                <input required type="number" min="0" step="1" value={editForm.price} onChange={(event) => setEditForm({ ...editForm, price: event.target.value })} placeholder="Price (₹)" className="w-full bg-card-800 border border-line-700 rounded-lg px-3 py-2 text-sm text-ink-0" />
                <div className="grid grid-cols-2 gap-3"><select value={editForm.category} onChange={(event) => setEditForm({ ...editForm, category: event.target.value })} className="bg-card-800 border border-line-700 rounded-lg px-3 py-2 text-sm text-ink-0">{categories.slice(1).map((value) => <option key={value}>{value}</option>)}</select><select value={editForm.condition} onChange={(event) => setEditForm({ ...editForm, condition: event.target.value })} className="bg-card-800 border border-line-700 rounded-lg px-3 py-2 text-sm text-ink-0">{["Like New", "Excellent", "Good", "Used"].map((value) => <option key={value}>{value}</option>)}</select></div>
                <input type="url" value={editForm.image} onChange={(event) => setEditForm({ ...editForm, image: event.target.value })} placeholder="Image URL (optional)" className="w-full bg-card-800 border border-line-700 rounded-lg px-3 py-2 text-sm text-ink-0" />
                <div className="flex gap-2">
                  <Button type="submit" full disabled={submitting}>{submitting ? "Saving..." : "Save changes"}</Button>
                  <Button type="button" variant="secondary" onClick={() => setEditing(false)}>Cancel</Button>
                </div>
              </form>
            ) : (
              <>
                <img src={selected.image || "/images/lpu-campus.jpg"} alt={selected.title} className="w-full max-h-72 rounded-lg object-cover" onError={(event) => { event.currentTarget.src = "/images/lpu-campus.jpg"; }} />
                <p className="text-brand-400 font-bold">{new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(selected.price)}</p>
                <p className="text-sm text-muted-300">{selected.description || "No description provided."}</p>
                <p className="text-xs text-muted-400">{selected.category} · {selected.condition} · {selected.campus}</p>
                {isSelectedMine ? (
                  <div className="flex flex-wrap gap-2 pt-1">
                    <Button size="sm" variant="secondary" icon={Pencil} onClick={() => setEditing(true)}>Edit</Button>
                    <Button size="sm" variant="secondary" disabled={submitting} onClick={markSold}>Mark as Sold</Button>
                    <Button size="sm" variant="danger" icon={Trash2} disabled={submitting} onClick={deleteListing}>Delete</Button>
                  </div>
                ) : (
                  <Button full onClick={() => contactSeller(selected)} disabled={!selected.seller?._id}>Contact seller</Button>
                )}
              </>
            )}
          </div>
        )}
      </Modal>
    </div>
  );
}
