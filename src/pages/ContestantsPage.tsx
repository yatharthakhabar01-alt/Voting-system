import React, { useEffect, useState } from 'react';
import { Search, Vote, Award, Filter, Sparkles, Eye, X } from 'lucide-react';
import { PublicContestant } from '../types';

interface ContestantsPageProps {
  onNavigate: (path: string, params?: Record<string, string>) => void;
}

export const ContestantsPage: React.FC<ContestantsPageProps> = ({ onNavigate }) => {
  const [contestants, setContestants] = useState<PublicContestant[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('ALL');
  const [previewContestant, setPreviewContestant] = useState<PublicContestant | null>(null);

  useEffect(() => {
    async function fetchContestants() {
      try {
        const res = await fetch('/api/public/contestants');
        if (res.ok) {
          const data = await res.json();
          setContestants(data);
        }
      } catch (err) {
        console.error('Failed to fetch contestants:', err);
      } finally {
        setLoading(false);
      }
    }
    fetchContestants();
  }, []);

  const categories = ['ALL', ...Array.from(new Set(contestants.map((c) => c.category)))];

  const filteredContestants = contestants.filter((c) => {
    const matchesSearch =
      c.name.toLowerCase().includes(search.toLowerCase()) ||
      c.description.toLowerCase().includes(search.toLowerCase()) ||
      c.contestantNumber.toString().includes(search);
    const matchesCategory = selectedCategory === 'ALL' || c.category === selectedCategory;
    return matchesSearch && matchesCategory;
  });

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 py-10 px-4 sm:px-6 lg:px-8">
      <div className="max-w-7xl mx-auto space-y-8">
        {/* Header Title */}
        <div className="text-center space-y-3 max-w-2xl mx-auto">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-500/10 border border-blue-500/20 text-blue-400 text-xs font-semibold">
            <Award className="w-3.5 h-3.5" />
            <span>Official Nominees 2026</span>
          </div>
          <h1 className="text-3xl sm:text-4xl font-extrabold text-white">Contestants Directory</h1>
          <p className="text-xs sm:text-sm text-slate-400">
            Explore the distinguished nominees participating in the 2026 Public Choice Contest.
          </p>
        </div>

        {/* Filters & Search Controls */}
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 flex flex-col md:flex-row items-center justify-between gap-4 shadow-xl">
          {/* Search Input */}
          <div className="relative w-full md:w-80">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by name, number, keywords..."
              className="w-full bg-slate-950 border border-slate-800 rounded-xl pl-10 pr-4 py-2.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-blue-500 transition-colors"
            />
          </div>

          {/* Category Filter Pills */}
          <div className="flex items-center gap-1.5 overflow-x-auto w-full md:w-auto pb-2 md:pb-0 scrollbar-none">
            <Filter className="w-3.5 h-3.5 text-slate-400 shrink-0 mr-1" />
            {categories.map((cat) => (
              <button
                key={cat}
                onClick={() => setSelectedCategory(cat)}
                className={`px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-all ${
                  selectedCategory === cat
                    ? 'bg-blue-600 text-white shadow-md'
                    : 'bg-slate-950 text-slate-400 hover:text-slate-200 border border-slate-800'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        {/* Contestants Grid */}
        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {[1, 2, 3, 4, 5, 6].map((i) => (
              <div key={i} className="h-72 rounded-2xl bg-slate-900/60 animate-pulse border border-slate-800"></div>
            ))}
          </div>
        ) : filteredContestants.length === 0 ? (
          <div className="text-center py-16 bg-slate-900/40 rounded-2xl border border-slate-800 space-y-3">
            <p className="text-sm text-slate-400">No contestants found matching your filter criteria.</p>
            <button
              onClick={() => {
                setSearch('');
                setSelectedCategory('ALL');
              }}
              className="text-xs font-semibold text-blue-400 hover:underline"
            >
              Reset Filters
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredContestants.map((c) => (
              <div
                key={c.id}
                className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden shadow-lg hover:border-slate-700 transition-all flex flex-col justify-between group"
              >
                <div>
                  <div className="relative h-56 bg-slate-950 overflow-hidden">
                    <img
                      src={c.photo}
                      alt={c.name}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                    />
                    <div className="absolute top-3 left-3 bg-blue-600 text-white font-black text-xs px-3 py-1 rounded-lg shadow-md flex items-center gap-1">
                      #{c.contestantNumber}
                    </div>

                    <button
                      onClick={() => setPreviewContestant(c)}
                      className="absolute top-3 right-3 p-2 bg-slate-900/80 backdrop-blur-md hover:bg-slate-900 text-slate-200 rounded-lg shadow transition-colors"
                      title="Quick Preview"
                    >
                      <Eye className="w-4 h-4" />
                    </button>

                    <div className="absolute bottom-3 left-3">
                      <span className="text-[11px] font-semibold bg-slate-900/90 backdrop-blur-md text-blue-300 border border-slate-700/80 px-2.5 py-0.5 rounded-full">
                        {c.category}
                      </span>
                    </div>
                  </div>

                  <div className="p-5 space-y-2">
                    <h3 className="font-bold text-lg text-slate-100 group-hover:text-blue-400 transition-colors">
                      {c.name}
                    </h3>
                    <p className="text-xs text-slate-400 leading-relaxed line-clamp-3">{c.description}</p>
                  </div>
                </div>

                {/* Bottom CTA Button */}
                <div className="p-5 pt-0">
                  <button
                    onClick={() => onNavigate('/vote', { contestantId: c.id })}
                    className="w-full py-2.5 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white font-bold rounded-xl text-xs shadow-md transition-all flex items-center justify-center gap-2 active:scale-95"
                  >
                    <Vote className="w-4 h-4" />
                    <span>Select & Vote for #{c.contestantNumber}</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Photo Preview Modal */}
      {previewContestant && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl max-w-lg w-full p-6 text-white shadow-2xl relative space-y-4">
            <button
              onClick={() => setPreviewContestant(null)}
              className="absolute top-4 right-4 text-slate-400 hover:text-white p-1 rounded-lg"
            >
              <X className="w-5 h-5" />
            </button>
            <div className="relative rounded-xl overflow-hidden h-72">
              <img
                src={previewContestant.photo}
                alt={previewContestant.name}
                className="w-full h-full object-cover"
              />
              <div className="absolute top-3 left-3 bg-blue-600 text-white font-bold text-xs px-3 py-1 rounded-lg">
                #{previewContestant.contestantNumber}
              </div>
            </div>
            <div>
              <span className="text-xs font-semibold text-blue-400">{previewContestant.category}</span>
              <h3 className="text-xl font-bold text-white">{previewContestant.name}</h3>
              <p className="text-xs text-slate-300 mt-2 leading-relaxed">{previewContestant.description}</p>
            </div>
            <button
              onClick={() => {
                const cid = previewContestant.id;
                setPreviewContestant(null);
                onNavigate('/vote', { contestantId: cid });
              }}
              className="w-full py-3 bg-blue-600 text-white rounded-xl font-bold text-xs shadow-md"
            >
              Proceed to Vote
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
