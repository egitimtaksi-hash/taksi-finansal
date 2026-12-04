import React, { useState, useEffect, useMemo } from 'react';
import { 
  Plus, Trash2, Edit2, TrendingUp, DollarSign, 
  Fuel, Wrench, User, Calendar as CalendarIcon, 
  Save, X, RefreshCw, AlertCircle, CheckCircle2,
  ChevronLeft, ChevronRight
} from 'lucide-react';

const API_URL = process.env.REACT_APP_API_URL;
const DRIVERS = ["Vecdi", "Cengiz", "Nuri"];
const ITEMS_PER_PAGE = 40;

export default function App() {
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);
  const [successMsg, setSuccessMsg] = useState(null);

  // Filtre ve Sayfalama State'leri
  const [filterType, setFilterType] = useState('all'); // all, daily, weekly, monthly, yearly, custom
  const [customStart, setCustomStart] = useState('');
  const [customEnd, setCustomEnd] = useState('');
  const [currentPage, setCurrentPage] = useState(1);

  // Form State'leri
  const initialFormState = {
    rowNumber: null,
    date: new Date().toISOString().split('T')[0],
    driver: 'Vecdi',
    startKm: '',
    endKm: '',
    revenue: '',
    kasa: '',
    veresiye: '',
    ibanPos: '',
    fuel: '',
    eldenVerilen: '',
    expense: '',
    bayram: 'Hayır',
    note: ''
  };
  const [formData, setFormData] = useState(initialFormState);
  const [isEditing, setIsEditing] = useState(false);

  // Verileri Çek
  const fetchLogs = async () => {
    setLoading(true);
    setError(null);
    try {
      if (!API_URL) throw new Error("API URL tanımlı değil (.env kontrol edin)");
      const res = await fetch(API_URL);
      const json = await res.json();
      if (json.status === 'success') {
        setLogs(json.data);
      } else {
        throw new Error(json.message || "Veri çekilemedi");
      }
    } catch (err) {
      setError("Bağlantı Hatası: " + err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchLogs();
  }, []);

  // Filtre değiştiğinde 1. sayfaya dön
  useEffect(() => {
    setCurrentPage(1);
  }, [filterType, customStart, customEnd]);

  // Bildirim Göster
  const showToast = (msg) => {
    setSuccessMsg(msg);
    setTimeout(() => setSuccessMsg(null), 3000);
  };

  // Form Kaydet / Güncelle
  const handleSubmit = async (e) => {
    e.preventDefault();
    if (
      formData.startKm === '' || formData.startKm === null ||
      formData.endKm === '' || formData.endKm === null ||
      formData.revenue === '' || formData.revenue === null
    ) {
      setError("Lütfen Alınan Km, Bırakılan Km ve Ciro alanlarını doldurun.");
      return;
    }

    setSubmitting(true);
    setError(null);

    const action = isEditing ? 'update' : 'add';
    const payload = {
      action,
      ...formData,
      startKm: Number(formData.startKm) || 0,
      endKm: Number(formData.endKm) || 0,
      revenue: Number(formData.revenue) || 0,
      kasa: Number(formData.kasa) || 0,
      veresiye: Number(formData.veresiye) || 0,
      ibanPos: Number(formData.ibanPos) || 0,
      fuel: Number(formData.fuel) || 0,
      eldenVerilen: Number(formData.eldenVerilen) || 0,
      expense: Number(formData.expense) || 0,
      bayram: formData.bayram || 'Hayır'
    };

    try {
      const res = await fetch(API_URL, {
        method: 'POST',
        body: JSON.stringify(payload)
      });
      const json = await res.json();
      
      if (json.status === 'success') {
        showToast(isEditing ? "Kayıt güncellendi!" : "Yeni kayıt eklendi!");
        setFormData(initialFormState);
        setIsEditing(false);
        fetchLogs();
      } else {
        throw new Error(json.message);
      }
    } catch (err) {
      setError("İşlem başarısız: " + err.message);
    } finally {
      setSubmitting(false);
    }
  };

  // Kayıt Sil
  const handleDelete = async (rowNumber) => {
    if (!window.confirm("Bu kaydı kalıcı olarak silmek istediğinize emin misiniz?")) return;
    
    setLoading(true);
    try {
      const res = await fetch(API_URL, {
        method: 'POST',
        body: JSON.stringify({ action: 'delete', rowNumber })
      });
      const json = await res.json();
      if (json.status === 'success') {
        showToast("Kayıt silindi.");
        fetchLogs();
      } else {
        throw new Error(json.message);
      }
    } catch (err) {
      setError("Silme hatası: " + err.message);
      setLoading(false);
    }
  };

  // Düzenleme Modunu Aç
  const handleEdit = (log) => {
    setFormData({
      rowNumber: log.rowNumber,
      date: log.date,
      driver: log.driver,
      startKm: log.startKm,
      endKm: log.endKm,
      revenue: log.revenue,
      kasa: log.kasa || '',
      veresiye: log.veresiye || '',
      ibanPos: log.ibanPos || '',
      fuel: log.fuel || '',
      eldenVerilen: log.eldenVerilen || '',
      expense: log.expense || '',
      bayram: log.bayram || 'Hayır',
      note: log.note || ''
    });
    setIsEditing(true);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Filtreleme ve En Yeniden En Eskiye Sıralama Mantığı
  const filteredLogs = useMemo(() => {
    const now = new Date();
    const todayStr = now.toISOString().split('T')[0];

    const filtered = logs.filter(log => {
      if (!log.date) return false;
      const logDate = new Date(log.date);
      
      if (filterType === 'daily') {
        return log.date === todayStr;
      }
      if (filterType === 'weekly') {
        const oneWeekAgo = new Date();
        oneWeekAgo.setDate(now.getDate() - 7);
        return logDate >= oneWeekAgo && logDate <= now;
      }
      if (filterType === 'monthly') {
        return logDate.getMonth() === now.getMonth() && logDate.getFullYear() === now.getFullYear();
      }
      if (filterType === 'yearly') {
        return logDate.getFullYear() === now.getFullYear();
      }
      if (filterType === 'custom') {
        if (customStart && log.date < customStart) return false;
        if (customEnd && log.date > customEnd) return false;
        return true;
      }
      return true;
    });

    return [...filtered].sort((a, b) => {
      if (b.date !== a.date) {
        return b.date.localeCompare(a.date);
      }
      return (b.rowNumber || 0) - (a.rowNumber || 0);
    });
  }, [logs, filterType, customStart, customEnd]);

  // Sayfalama Hesaplamaları
  const totalPages = Math.max(1, Math.ceil(filteredLogs.length / ITEMS_PER_PAGE));
  const paginatedLogs = useMemo(() => {
    const startIndex = (currentPage - 1) * ITEMS_PER_PAGE;
    return filteredLogs.slice(startIndex, startIndex + ITEMS_PER_PAGE);
  }, [filteredLogs, currentPage]);

  // Özet Hesaplamalar
  const stats = useMemo(() => {
    let totalRevenue = 0;
    let totalFuel = 0;
    let totalExpense = 0;
    let totalKm = 0;
    let driverStats = { Vecdi: 0, Cengiz: 0, Nuri: 0 };

    filteredLogs.forEach(log => {
      const rev = Number(log.revenue) || 0;
      const fuel = Number(log.fuel) || 0;
      const exp = Number(log.expense) || 0;
      const km = (Number(log.endKm) || 0) - (Number(log.startKm) || 0);
      const isBayram = log.bayram === 'Evet';
      const driverShare = rev * (isBayram ? 0.40 : 0.30);

      totalRevenue += rev;
      totalFuel += fuel;
      totalExpense += exp;
      if (km > 0) totalKm += km;

      if (driverStats[log.driver] !== undefined) {
        driverStats[log.driver] += driverShare;
      } else {
        driverStats[log.driver] = driverShare;
      }
    });

    const netProfit = totalRevenue - (totalFuel + totalExpense);
    const revPerKm = totalKm > 0 ? (totalRevenue / totalKm).toFixed(2) : "0.00";
    const costPerKm = totalKm > 0 ? ((totalFuel + totalExpense) / totalKm).toFixed(2) : "0.00";

    return {
      totalRevenue,
      totalFuel,
      totalExpense,
      totalKm,
      netProfit,
      revPerKm,
      costPerKm,
      driverStats
    };
  }, [filteredLogs]);

  // Para Formatı
  const formatCurrency = (val) => {
    return new Intl.NumberFormat('tr-TR', { style: 'currency', currency: 'TRY' }).format(val || 0);
  };

  return (
    <div className="min-h-screen bg-slate-900 text-slate-100 font-sans pb-12">
      {/* Üst Bar */}
      <header className="bg-slate-800 border-b border-slate-700 sticky top-0 z-10 shadow-md">
        <div className="max-w-7xl mx-auto px-4 py-4 flex flex-wrap justify-between items-center gap-4">
          <div className="flex items-center space-x-3">
            <div className="bg-amber-500 text-slate-900 p-2 rounded-lg font-bold text-xl">
              TAKSİ
            </div>
            <div>
              <h1 className="text-xl font-bold text-white tracking-wide">Yaka Taksi</h1>
              <p className="text-xs text-slate-400">Gelir / Gider & Şoför Hakediş Sistemi</p>
            </div>
          </div>

          <button 
            onClick={fetchLogs} 
            disabled={loading}
            className="flex items-center space-x-2 bg-slate-700 hover:bg-slate-600 text-slate-200 px-3 py-2 rounded-lg text-sm transition"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            <span>Yenile</span>
          </button>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 pt-6 space-y-8">
        
        {/* Bildirimler */}
        {error && (
          <div className="bg-red-500/10 border border-red-500 text-red-400 px-4 py-3 rounded-lg flex items-center justify-between">
            <div className="flex items-center space-x-2">
              <AlertCircle className="w-5 h-5 flex-shrink-0" />
              <span>{error}</span>
            </div>
            <button onClick={() => setError(null)}><X className="w-4 h-4" /></button>
          </div>
        )}
        
        {successMsg && (
          <div className="bg-emerald-500/10 border border-emerald-500 text-emerald-400 px-4 py-3 rounded-lg flex items-center space-x-2">
            <CheckCircle2 className="w-5 h-5" />
            <span>{successMsg}</span>
          </div>
        )}

        {/* Veri Giriş Formu */}
        <section className="bg-slate-800 rounded-xl border border-slate-700 p-6 shadow-lg">
          <div className="flex items-center justify-between mb-4 pb-2 border-b border-slate-700">
            <h2 className="text-lg font-semibold text-amber-400 flex items-center gap-2">
              {isEditing ? <Edit2 className="w-5 h-5" /> : <Plus className="w-5 h-5" />}
              {isEditing ? `Kayıt Düzenle (Satır #${formData.rowNumber})` : "Yeni Günlük Kayıt Ekle"}
            </h2>
            {isEditing && (
              <button 
                onClick={() => { setIsEditing(false); setFormData(initialFormState); }}
                className="text-xs bg-slate-700 hover:bg-slate-600 px-3 py-1 rounded text-slate-300"
              >
                İptal Et
              </button>
            )}
          </div>

          <form onSubmit={handleSubmit} className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
            {/* 1. Tarih */}
            <div>
              <label className="block text-xs text-slate-400 mb-1">Tarih</label>
              <input 
                type="date" 
                value={formData.date}
                onChange={e => setFormData({...formData, date: e.target.value})}
                className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-sm focus:border-amber-500 focus:outline-none"
              />
            </div>

            {/* 2. Şoför */}
            <div>
              <label className="block text-xs text-slate-400 mb-1">Şoför</label>
              <select 
                value={formData.driver}
                onChange={e => setFormData({...formData, driver: e.target.value})}
                className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-sm focus:border-amber-500 focus:outline-none"
              >
                {DRIVERS.map(d => <option key={d} value={d}>{d}</option>)}
              </select>
            </div>

            {/* 3. Alınan Km (Zorunlu) */}
            <div>
              <label className="block text-xs text-amber-400 font-medium mb-1">Alınan Km *</label>
              <input 
                type="number" 
                required
                placeholder="10500"
                value={formData.startKm}
                onChange={e => setFormData({...formData, startKm: e.target.value})}
                className="w-full bg-slate-900 border border-amber-500/50 rounded-lg px-3 py-2 text-sm focus:border-amber-500 focus:outline-none"
              />
            </div>

            {/* 4. Bırakılan Km (Zorunlu) */}
            <div>
              <label className="block text-xs text-amber-400 font-medium mb-1">Bırakılan Km *</label>
              <input 
                type="number" 
                required
                placeholder="10750"
                value={formData.endKm}
                onChange={e => setFormData({...formData, endKm: e.target.value})}
                className="w-full bg-slate-900 border border-amber-500/50 rounded-lg px-3 py-2 text-sm focus:border-amber-500 focus:outline-none"
              />
            </div>

            {/* 5. Ciro (Zorunlu) */}
            <div>
              <label className="block text-xs text-amber-400 font-medium mb-1">Ciro (₺) *</label>
              <input 
                type="number" 
                step="0.01"
                required
                placeholder="0.00"
                value={formData.revenue}
                onChange={e => setFormData({...formData, revenue: e.target.value})}
                className="w-full bg-slate-900 border border-amber-500/50 rounded-lg px-3 py-2 text-sm focus:border-amber-500 focus:outline-none"
              />
            </div>

            {/* 6. Kasa */}
            <div>
              <label className="block text-xs text-slate-400 mb-1">Kasa (₺)</label>
              <input 
                type="number" 
                step="0.01"
                placeholder="0.00"
                value={formData.kasa}
                onChange={e => setFormData({...formData, kasa: e.target.value})}
                className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-sm focus:border-amber-500 focus:outline-none"
              />
            </div>

            {/* 7. Veresiye */}
            <div>
              <label className="block text-xs text-slate-400 mb-1">Veresiye (₺)</label>
              <input 
                type="number" 
                step="0.01"
                placeholder="0.00"
                value={formData.veresiye}
                onChange={e => setFormData({...formData, veresiye: e.target.value})}
                className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-sm focus:border-amber-500 focus:outline-none"
              />
            </div>

            {/* 8. IBAN-POS */}
            <div>
              <label className="block text-xs text-slate-400 mb-1">IBAN-POS (₺)</label>
              <input 
                type="number" 
                step="0.01"
                placeholder="0.00"
                value={formData.ibanPos}
                onChange={e => setFormData({...formData, ibanPos: e.target.value})}
                className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-sm focus:border-amber-500 focus:outline-none"
              />
            </div>

            {/* 9. Yakıt */}
            <div>
              <label className="block text-xs text-slate-400 mb-1">Yakıt (₺)</label>
              <input 
                type="number" 
                step="0.01"
                placeholder="0.00"
                value={formData.fuel}
                onChange={e => setFormData({...formData, fuel: e.target.value})}
                className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-sm focus:border-amber-500 focus:outline-none"
              />
            </div>

            {/* 10. Elden Verilen */}
            <div>
              <label className="block text-xs text-slate-400 mb-1">Elden Verilen (₺)</label>
              <input 
                type="number" 
                step="0.01"
                placeholder="0.00"
                value={formData.eldenVerilen}
                onChange={e => setFormData({...formData, eldenVerilen: e.target.value})}
                className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-sm focus:border-amber-500 focus:outline-none"
              />
            </div>

            {/* 11. Diğer Gider */}
            <div>
              <label className="block text-xs text-slate-400 mb-1">Diğer Gider (₺)</label>
              <input 
                type="number" 
                step="0.01"
                placeholder="0.00"
                value={formData.expense}
                onChange={e => setFormData({...formData, expense: e.target.value})}
                className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-sm focus:border-amber-500 focus:outline-none"
              />
            </div>

            {/* 12. Bayram */}
            <div>
              <label className="block text-xs text-slate-400 mb-1">Bayram</label>
              <select 
                value={formData.bayram}
                onChange={e => setFormData({...formData, bayram: e.target.value})}
                className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-sm focus:border-amber-500 focus:outline-none"
              >
                <option value="Hayır">Hayır (%30)</option>
                <option value="Evet">Evet (%40)</option>
              </select>
            </div>

            {/* 13. Açıklama */}
            <div className="sm:col-span-2 md:col-span-3 lg:col-span-3">
              <label className="block text-xs text-slate-400 mb-1">Açıklama</label>
              <input 
                type="text" 
                placeholder="Yıkama, bakım, vb..."
                value={formData.note}
                onChange={e => setFormData({...formData, note: e.target.value})}
                className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-sm focus:border-amber-500 focus:outline-none"
              />
            </div>

            {/* Kaydet Butonu */}
            <div className="flex items-end justify-end">
              <button 
                type="submit" 
                disabled={submitting}
                className="w-full bg-amber-500 hover:bg-amber-600 text-slate-900 font-bold px-6 py-2 rounded-lg flex items-center justify-center space-x-2 transition disabled:opacity-50"
              >
                <Save className="w-4 h-4" />
                <span>{submitting ? "İşleniyor..." : (isEditing ? "Güncelle" : "Kaydet")}</span>
              </button>
            </div>
          </form>
        </section>

        {/* Filtreleme ve Raporlar */}
        <section className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-4 bg-slate-800 p-4 rounded-xl border border-slate-700">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider mr-2 flex items-center gap-1">
                <CalendarIcon className="w-4 h-4" /> Zaman Filtresi:
              </span>
              {[
                { id: 'all', label: 'Tümü' },
                { id: 'daily', label: 'Bugün' },
                { id: 'weekly', label: 'Son 7 Gün' },
                { id: 'monthly', label: 'Bu Ay' },
                { id: 'yearly', label: 'Bu Yıl' },
                { id: 'custom', label: 'Özel Aralık' },
              ].map(tab => (
                <button
                  key={tab.id}
                  onClick={() => setFilterType(tab.id)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium transition ${
                    filterType === tab.id 
                    ? 'bg-amber-500 text-slate-900 font-bold' 
                    : 'bg-slate-700 text-slate-300 hover:bg-slate-600'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            {filterType === 'custom' && (
              <div className="flex items-center gap-2 text-xs">
                <input 
                  type="date" 
                  value={customStart} 
                  onChange={e => setCustomStart(e.target.value)}
                  className="bg-slate-900 border border-slate-700 rounded px-2 py-1"
                />
                <span>-</span>
                <input 
                  type="date" 
                  value={customEnd} 
                  onChange={e => setCustomEnd(e.target.value)}
                  className="bg-slate-900 border border-slate-700 rounded px-2 py-1"
                />
              </div>
            )}
          </div>

          {/* İstatistik Kartları */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
            {/* Toplam Mesafe */}
            <div className="bg-slate-800 p-5 rounded-xl border border-slate-700">
              <div className="flex justify-between items-start">
                <div>
                  <p className="text-xs text-slate-400">Toplam Mesafe</p>
                  <h3 className="text-2xl font-bold text-white mt-1">{stats.totalKm.toLocaleString()} <span className="text-sm font-normal text-slate-400">km</span></h3>
                </div>
                <div className="p-2 bg-blue-500/10 text-blue-400 rounded-lg">
                  <TrendingUp className="w-5 h-5" />
                </div>
              </div>
              <div className="mt-4 pt-3 border-t border-slate-700/50 flex justify-between text-xs">
                <span className="text-slate-400">Km Başı Ciro:</span>
                <span className="text-emerald-400 font-semibold">{stats.revPerKm} ₺</span>
              </div>
            </div>

            {/* Toplam Ciro */}
            <div className="bg-slate-800 p-5 rounded-xl border border-slate-700">
              <div className="flex justify-between items-start">
                <div>
                  <p className="text-xs text-slate-400">Toplam Ciro</p>
                  <h3 className="text-2xl font-bold text-emerald-400 mt-1">{formatCurrency(stats.totalRevenue)}</h3>
                </div>
                <div className="p-2 bg-emerald-500/10 text-emerald-400 rounded-lg">
                  <DollarSign className="w-5 h-5" />
                </div>
              </div>
              <div className="mt-4 pt-3 border-t border-slate-700/50 flex justify-between text-xs">
                <span className="text-slate-400">Sefer Sayısı:</span>
                <span className="text-slate-200 font-semibold">{filteredLogs.length} Gün</span>
              </div>
            </div>

            {/* Toplam Yakıt */}
            <div className="bg-slate-800 p-5 rounded-xl border border-slate-700">
              <div className="flex justify-between items-start">
                <div>
                  <p className="text-xs text-slate-400">Toplam Yakıt</p>
                  <h3 className="text-2xl font-bold text-rose-400 mt-1">{formatCurrency(stats.totalFuel)}</h3>
                </div>
                <div className="p-2 bg-rose-500/10 text-rose-400 rounded-lg">
                  <Fuel className="w-5 h-5" />
                </div>
              </div>
              <div className="mt-4 pt-3 border-t border-slate-700/50 flex justify-between text-xs">
                <span className="text-slate-400">Km Başı Gider:</span>
                <span className="text-rose-400 font-semibold">{stats.costPerKm} ₺</span>
              </div>
            </div>

            {/* Diğer Giderler */}
            <div className="bg-slate-800 p-5 rounded-xl border border-slate-700">
              <div className="flex justify-between items-start">
                <div>
                  <p className="text-xs text-slate-400">Diğer Giderler</p>
                  <h3 className="text-2xl font-bold text-amber-400 mt-1">{formatCurrency(stats.totalExpense)}</h3>
                </div>
                <div className="p-2 bg-amber-500/10 text-amber-400 rounded-lg">
                  <Wrench className="w-5 h-5" />
                </div>
              </div>
              <div className="mt-4 pt-3 border-t border-slate-700/50 flex justify-between text-xs">
                <span className="text-slate-400">Toplam Gider:</span>
                <span className="text-slate-200 font-semibold">{formatCurrency(stats.totalFuel + stats.totalExpense)}</span>
              </div>
            </div>

            {/* Net Kâr / Zarar */}
            <div className={`p-5 rounded-xl border ${stats.netProfit >= 0 ? 'bg-slate-800 border-emerald-500/30' : 'bg-red-950/20 border-red-500/50'}`}>
              <div className="flex justify-between items-start">
                <div>
                  <p className="text-xs text-slate-400">Net Kâr / Zarar</p>
                  <h3 className={`text-2xl font-bold mt-1 ${stats.netProfit >= 0 ? 'text-white' : 'text-red-400'}`}>
                    {formatCurrency(stats.netProfit)}
                  </h3>
                </div>
                <div className={`p-2 rounded-lg ${stats.netProfit >= 0 ? 'bg-emerald-500/20 text-emerald-400' : 'bg-red-500/20 text-red-400'}`}>
                  <TrendingUp className="w-5 h-5" />
                </div>
              </div>
              <div className="mt-4 pt-3 border-t border-slate-700/50 flex justify-between text-xs">
                <span className="text-slate-400">Durum:</span>
                <span className={`font-bold ${stats.netProfit >= 0 ? 'text-emerald-400' : 'text-red-400'}`}>
                  {stats.netProfit >= 0 ? 'KÂRDA' : 'ZARARDA'}
                </span>
              </div>
            </div>
          </div>

          {/* Şoför Hakediş Kartları */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {DRIVERS.map(driver => (
              <div key={driver} className="bg-slate-800/60 border border-slate-700/80 rounded-xl p-4 flex items-center justify-between">
                <div className="flex items-center space-x-3">
                  <div className="w-10 h-10 rounded-full bg-slate-700 flex items-center justify-center text-amber-400 font-bold">
                    <User className="w-5 h-5" />
                  </div>
                  <div>
                    <h4 className="font-bold text-slate-200">{driver}</h4>
                    <p className="text-xs text-slate-400">Şoför Hakedişi (%30 / Bayram %40)</p>
                  </div>
                </div>
                <div className="text-right">
                  <span className="text-xl font-bold text-amber-400">
                    {formatCurrency(stats.driverStats[driver] || 0)}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Kayıt Listesi Tablosu */}
        <section className="bg-slate-800 rounded-xl border border-slate-700 overflow-hidden shadow-lg">
          <div className="p-4 border-b border-slate-700 flex flex-wrap justify-between items-center gap-2">
            <h3 className="font-semibold text-slate-200">
              Günlük Kayıtlar ({filteredLogs.length} Kayıt)
            </h3>
            <span className="text-xs text-slate-400">
              Sayfa {currentPage} / {totalPages}
            </span>
          </div>
          
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-900/50 text-slate-400 text-xs uppercase border-b border-slate-700 whitespace-nowrap">
                  <th className="p-3">Tarih</th>
                  <th className="p-3">Şoför</th>
                  <th className="p-3 text-right">Ciro</th>
                  <th className="p-3 text-right">Kasa</th>
                  <th className="p-3 text-right text-amber-400">Toplam</th>
                  <th className="p-3 text-right">Veresiye</th>
                  <th className="p-3 text-right">IBAN-POS</th>
                  <th className="p-3 text-right">Şoför Payı</th>
                  <th className="p-3 text-right">Yakıt</th>
                  <th className="p-3 text-right">Elden Verilen</th>
                  <th className="p-3 text-right">Diğer Gider</th>
                  <th className="p-3 text-right text-emerald-400">Kalan</th>
                  <th className="p-3 text-right">Km Ort.</th>
                  <th className="p-3">Açıklama</th>
                  <th className="p-3 text-center">İşlemler</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-700/50 text-sm whitespace-nowrap">
                {loading ? (
                  <tr>
                    <td colSpan="15" className="p-8 text-center text-slate-400">Veriler yükleniyor...</td>
                  </tr>
                ) : paginatedLogs.length === 0 ? (
                  <tr>
                    <td colSpan="15" className="p-8 text-center text-slate-400">Kayıt bulunamadı.</td>
                  </tr>
                ) : (
                  paginatedLogs.map((log) => {
                    const rev = Number(log.revenue) || 0;
                    const kasa = Number(log.kasa) || 0;
                    const toplam = rev + kasa;
                    const veresiye = Number(log.veresiye) || 0;
                    const ibanPos = Number(log.ibanPos) || 0;
                    const isBayram = log.bayram === 'Evet';
                    const driverShare = rev * (isBayram ? 0.40 : 0.30);
                    const fuel = Number(log.fuel) || 0;
                    const eldenVerilen = Number(log.eldenVerilen) || 0;
                    const expense = Number(log.expense) || 0;
                    const kalan = toplam - (veresiye + ibanPos + driverShare + fuel + eldenVerilen + expense);
                    const dailyKm = (Number(log.endKm) || 0) - (Number(log.startKm) || 0);
                    const kmOrt = dailyKm > 0 ? (rev / dailyKm).toFixed(2) : "0.00";

                    const getDriverBadgeClass = (driverName) => {
                      if (driverName === 'Vecdi') return 'bg-blue-500/10 text-blue-400 border-blue-500/20';
                      if (driverName === 'Cengiz') return 'bg-purple-500/10 text-purple-400 border-purple-500/20';
                      return 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20';
                    };

                    return (
                      <tr key={log.rowNumber} className="hover:bg-slate-700/30 transition">
                        <td className="p-3 font-mono text-xs">{log.date}</td>
                        <td className="p-3">
                          <span className={`px-2 py-0.5 rounded text-xs font-medium border ${getDriverBadgeClass(log.driver)}`}>
                            {log.driver}
                          </span>
                        </td>
                        <td className="p-3 text-right font-semibold text-emerald-400">
                          {formatCurrency(rev)}
                        </td>
                        <td className="p-3 text-right text-slate-300">
                          {formatCurrency(kasa)}
                        </td>
                        <td className="p-3 text-right font-bold text-amber-400">
                          {formatCurrency(toplam)}
                        </td>
                        <td className="p-3 text-right text-slate-300">
                          {formatCurrency(veresiye)}
                        </td>
                        <td className="p-3 text-right text-slate-300">
                          {formatCurrency(ibanPos)}
                        </td>
                        <td className="p-3 text-right text-amber-300">
                          {formatCurrency(driverShare)}
                          {isBayram && <span className="ml-1 text-[10px] bg-amber-500/20 text-amber-400 px-1 rounded">%40</span>}
                        </td>
                        <td className="p-3 text-right text-rose-400">
                          {fuel > 0 ? `-${formatCurrency(fuel)}` : formatCurrency(0)}
                        </td>
                        <td className="p-3 text-right text-rose-300">
                          {eldenVerilen > 0 ? `-${formatCurrency(eldenVerilen)}` : formatCurrency(0)}
                        </td>
                        <td className="p-3 text-right text-rose-300">
                          {expense > 0 ? `-${formatCurrency(expense)}` : formatCurrency(0)}
                        </td>
                        <td className={`p-3 text-right font-bold ${kalan >= 0 ? 'text-emerald-400' : 'text-red-400'}`}>
                          {formatCurrency(kalan)}
                        </td>
                        <td className="p-3 text-right font-mono text-xs text-slate-300">
                          {kmOrt} ₺
                        </td>
                        <td className="p-3 text-xs text-slate-400 max-w-[160px] truncate" title={log.note}>
                          {log.note || "-"}
                        </td>
                        <td className="p-3">
                          <div className="flex items-center justify-center space-x-2">
                            <button 
                              onClick={() => handleEdit(log)}
                              className="p-1.5 text-slate-400 hover:text-amber-400 hover:bg-slate-700 rounded transition"
                              title="Düzenle"
                            >
                              <Edit2 className="w-4 h-4" />
                            </button>
                            <button 
                              onClick={() => handleDelete(log.rowNumber)}
                              className="p-1.5 text-slate-400 hover:text-rose-400 hover:bg-slate-700 rounded transition"
                              title="Sil"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>

          {/* Sayfalama Kontrolleri */}
          {totalPages > 1 && (
            <div className="p-4 border-t border-slate-700 flex flex-wrap items-center justify-between gap-4 bg-slate-900/30">
              <div className="text-xs text-slate-400">
                Toplam <span className="text-slate-200 font-semibold">{filteredLogs.length}</span> kayıttan{' '}
                <span className="text-slate-200 font-semibold">{(currentPage - 1) * ITEMS_PER_PAGE + 1}</span> -{' '}
                <span className="text-slate-200 font-semibold">{Math.min(currentPage * ITEMS_PER_PAGE, filteredLogs.length)}</span> arası gösteriliyor
              </div>

              <div className="flex items-center space-x-1">
                <button
                  onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))}
                  disabled={currentPage === 1}
                  className="p-2 rounded-lg bg-slate-700 text-slate-200 hover:bg-slate-600 disabled:opacity-40 disabled:cursor-not-allowed transition"
                  title="Önceki Sayfa"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>

                {Array.from({ length: totalPages }, (_, idx) => idx + 1).map(page => (
                  <button
                    key={page}
                    onClick={() => setCurrentPage(page)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-medium transition ${
                      currentPage === page
                        ? 'bg-amber-500 text-slate-900 font-bold'
                        : 'bg-slate-700 text-slate-300 hover:bg-slate-600'
                    }`}
                  >
                    {page}
                  </button>
                ))}

                <button
                  onClick={() => setCurrentPage(prev => Math.min(totalPages, prev + 1))}
                  disabled={currentPage === totalPages}
                  className="p-2 rounded-lg bg-slate-700 text-slate-200 hover:bg-slate-600 disabled:opacity-40 disabled:cursor-not-allowed transition"
                  title="Sonraki Sayfa"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}
        </section>

      </main>
    </div>
  );
}
