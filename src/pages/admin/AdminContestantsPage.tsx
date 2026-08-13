import React, { useEffect, useState } from 'react';
import { Plus, Edit, Trash2, ShieldAlert, ArrowUp, ArrowDown, X, CheckCircle2 } from 'lucide-react';
import { Contestant } from '../../types';

export const AdminContestantsPage: React.FC = () => {
  const [contestants, setContestants] = useState<Contestant[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);

  // Form State
  const [number, setNumber] = useState<number>(101);
  const [name, setName] = useState('');
  const [photo, setPhoto] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState('');
  const [status, setStatus] = useState<'ACTIVE' | 'INACTIVE' | 'DISQUALIFIED'>('ACTIVE');
  const [displayOrder, setDisplayOrder] = useState<number>(1);
  const [error, setError] = useState<string | null>(null);

  const fetchContestants = async () => {
    try {
      const res = await fetch('/api/admin/contestants');
      if (res.ok) {
        const data = await res.json();
        setContestants(data);
      }
    } catch (err) {
      console.error('Failed to fetch contestants:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchContestants();
  }, []);

  const openCreateModal = () => {
    setEditingId(null);
    const nextNum = contestants.length > 0 ? Math.max(...contestants.map((c) => c.contestantNumber)) + 1 : 101;
    setNumber(nextNum);
    setName('');
    setPhoto('https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=600&auto=format&fit=crop&q=80');
    setDescription('');
    setCategory('General');
    setStatus('ACTIVE');
    setDisplayOrder(nextNum);
    setError(null);
    setShowModal(true);
  };

  const openEditModal = (c: Contestant) => {
    setEditingId(c.id);
    setNumber(c.contestantNumber);
    setName(c.name);
    setPhoto(c.photo);
    setDescription(c.description);
    setCategory(c.category);
    setStatus(c.status);
    setDisplayOrder(c.displayOrder);
    setError(null);
    setShowModal(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const payload = {
      contestantNumber: Number(number),
      name: name.trim(),
      photo: photo.trim(),
      description: description.trim(),
      category: category.trim(),
      status,
      displayOrder: Number(displayOrder),
    };

    try {
      const url = editingId ? `/api/admin/contestants/${editingId}` : '/api/admin/contestants';
      const method = editingId ? 'PUT' : 'POST';

      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Operation failed.');
      }

      setShowModal(false);
      await fetchContestants();
    } catch (err: any) {
      setError(err.message || 'Save failed.');
    }
  };

  const handleDelete = async (id: string, contestantName: string) => {
    if (!window.confirm(`Are you sure you want to delete contestant '${contestantName}'?`)) return;

    try {
      const res = await fetch(`/api/admin/contestants/${id}`, { method: 'DELETE' });
      const data = await res.json();
      if (!res.ok) {
        alert(data.error || 'Failed to delete contestant.');
        return;
      }
      await fetchContestants();
    } catch (err) {
      alert('Delete failed.');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 bg-slate-900 border border-slate-800 p-6 rounded-2xl shadow-xl">
        <div>
          <h1 className="text-2xl font-bold text-white">Contestants Management</h1>
          <p className="text-xs text-slate-400">Add, edit, activate, deactivate or disqualify contest nominees.</p>
        </div>

        <button
          onClick={openCreateModal}
          className="px-4 py-2.5 bg-blue-600 hover:bg-blue-500 text-white font-bold rounded-xl text-xs shadow-md flex items-center gap-2 transition-all active:scale-95"
        >
          <Plus className="w-4 h-4" /> Add New Contestant
        </button>
      </div>

      {loading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-20 bg-slate-900 rounded-2xl animate-pulse"></div>
          ))}
        </div>
      ) : (
        <div className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden shadow-xl">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs text-slate-300">
              <thead className="bg-slate-950 text-slate-400 uppercase text-[10px] border-b border-slate-800">
                <tr>
                  <th className="p-3.5"># No</th>
                  <th className="p-3.5">Contestant Profile</th>
                  <th className="p-3.5">Category</th>
                  <th className="p-3.5">Status</th>
                  <th className="p-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/80">
                {contestants.map((c) => (
                  <tr key={c.id} className="hover:bg-slate-950/40 transition-colors">
                    <td className="p-3.5 font-bold text-blue-400">#{c.contestantNumber}</td>
                    <td className="p-3.5">
                      <div className="flex items-center gap-3">
                        <img
                          src={c.photo}
                          alt={c.name}
                          className="w-10 h-10 rounded-lg object-cover border border-slate-700 shrink-0"
                        />
                        <div>
                          <span className="font-bold text-slate-200 text-sm block">{c.name}</span>
                          <span className="text-[11px] text-slate-400 line-clamp-1 max-w-xs">{c.description}</span>
                        </div>
                      </div>
                    </td>
                    <td className="p-3.5 font-semibold text-slate-300">{c.category}</td>
                    <td className="p-3.5">
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold border ${
                          c.status === 'ACTIVE'
                            ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20'
                            : c.status === 'INACTIVE'
                            ? 'bg-amber-500/10 text-amber-400 border-amber-500/20'
                            : 'bg-red-500/10 text-red-400 border-red-500/20'
                        }`}
                      >
                        {c.status}
                      </span>
                    </td>
                    <td className="p-3.5 text-right space-x-2">
                      <button
                        onClick={() => openEditModal(c)}
                        className="p-1.5 text-slate-400 hover:text-blue-400 hover:bg-slate-800 rounded-lg transition-colors"
                        title="Edit"
                      >
                        <Edit className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => handleDelete(c.id, c.name)}
                        className="p-1.5 text-slate-400 hover:text-red-400 hover:bg-slate-800 rounded-lg transition-colors"
                        title="Delete"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Add / Edit Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl max-w-lg w-full p-6 text-white shadow-2xl relative space-y-4">
            <button
              onClick={() => setShowModal(false)}
              className="absolute top-4 right-4 text-slate-400 hover:text-white p-1 rounded-lg"
            >
              <X className="w-5 h-5" />
            </button>

            <h3 className="font-bold text-lg">{editingId ? 'Edit Contestant' : 'Add New Contestant'}</h3>

            {error && (
              <div className="p-3 rounded-xl bg-red-500/10 border border-red-500/20 text-red-400 text-xs">
                {error}
              </div>
            )}

            <form onSubmit={handleSave} className="space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-300 mb-1">Contestant Number *</label>
                  <input
                    type="number"
                    required
                    value={number}
                    onChange={(e) => setNumber(Number(e.target.value))}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-300 mb-1">Category *</label>
                  <input
                    type="text"
                    required
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white"
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-300 mb-1">Full Name *</label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-300 mb-1">Photo Image URL</label>
                <input
                  type="url"
                  value={photo}
                  onChange={(e) => setPhoto(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-300 mb-1">Description / Biography *</label>
                <textarea
                  required
                  rows={3}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-300 mb-1">Status</label>
                <select
                  value={status}
                  onChange={(e) => setStatus(e.target.value as any)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white"
                >
                  <option value="ACTIVE">ACTIVE</option>
                  <option value="INACTIVE">INACTIVE</option>
                  <option value="DISQUALIFIED">DISQUALIFIED</option>
                </select>
              </div>

              <div className="pt-2 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="px-4 py-2 bg-slate-800 text-slate-300 rounded-xl font-semibold"
                >
                  Cancel
                </button>
                <button type="submit" className="px-5 py-2 bg-blue-600 text-white rounded-xl font-bold shadow-md">
                  Save Contestant
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
