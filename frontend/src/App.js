import React, { useState, useEffect, useMemo } from 'react';

const API_URL = process.env.REACT_APP_API_URL;

const emptyForm = {
  date: '',
  driver: 'Vecdi',
  startKm: '',
  endKm: '',
  revenue: '',
  fuel: '',
  expense: '',
  note: ''
};

function toNum(v) {
  const n = Number(v);
  return isFinite(n) ? n : 0;
}

function isoToday() {
  return new Date().toISOString().split('T')[0];
}

function isoDate(d) {
  return d.toISOString().split('T')[0];
}

function getWeekRange() {
  const today = new Date();
  const day = today.getDay();
  const diff = day === 0 ? -6 : 1 - day;
  const mon = new Date(today);
  mon.setDate(today.getDate() + diff);
  mon.setHours(0, 0, 0, 0);
  const sun = new Date(mon);
  sun.setDate(mon.getDate() + 6);
  return { start: isoDate(mon), end: isoDate(sun) };
}

function getYearRange() {
  const today = new Date();
  const start = new Date(today.getFullYear(), 0, 1);
  const end = new Date(today.getFullYear(), 11, 31);
  return { start: isoDate(start), end: isoDate(end) };
}

function getMonthRange() {
  const today = new Date();
  const start = new Date(today.getFullYear(), today.getMonth(), 1);
  const end = new Date(today.getFullYear(), today.getMonth() + 1, 0);
  return { start: isoDate(start), end: isoDate(end) };
}

async function apiCall(action, payload = {}) {
  const body = new URLSearchParams();
  body.append('action', action);
  body.append('payload', JSON.stringify(payload));
  const res = await fetch(API_URL, { method: 'POST', body });
  const data = await res.json();
  if (!data.success) throw new Error(data.error || 'İşlem başarısız');
  return data;
}

async function fetchLogs() {
  const res = await fetch(API_URL + '?t=' + Date.now());
  const data = await res.json();
  return (data.logs || []).map(l => ({ ...l, rowNumber: Number(l.rowNumber) }));
}

const PERIOD_LABELS = { tumu: 'Tümü', gunluk: 'Günlük', haftalik: 'Haftalık', aylik: 'Aylık', yillik: 'Yıllık', ozel: 'Özel Aralık' };
const SHOW_COST_PERIODS = new Set(['haftalik', 'aylik', 'yillik', 'ozel', 'tumu']);

function App() {
  const [logs, setLogs] = useState([]);
  const [form, setForm] = useState(emptyForm);
  const [editRowNumber, setEditRowNumber] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [period, setPeriod] = useState('tumu');
  const [customStart, setCustomStart] = useState('');
  const [customEnd, setCustomEnd] = useState('');

  const reload = async () => {
    setLoading(true);
    try { setLogs(await fetchLogs()); } catch (e) { setError(e.message); } finally { setLoading(false); }
  };

  useEffect(() => { reload(); }, []); // eslint-disable-line

  const handleChange = e => setForm({ ...form, [e.target.name]: e.target.value });

  const handleSubmit = async e => {
    e.preventDefault();
    if (toNum(form.endKm) <= toNum(form.startKm)) {
      setError('Bırakılan Km, Alınan Km\'den büyük olmalıdır.');
      return;
    }
    setError('');
    setLoading(true);
    try {
      if (editRowNumber) {
        await apiCall('update', { rowNumber: editRowNumber, record: form });
      } else {
        await apiCall('add', { record: form });
      }
      await reload();
      setEditRowNumber(null);
      setForm(emptyForm);
    } catch (e) { setError(e.message); } finally { setLoading(false); }
  };

  const handleDelete = async rowNumber => {
    if (!window.confirm('Kayıt silinsin mi?')) return;
    setLoading(true);
    try { await apiCall('delete', { rowNumber }); await reload(); }
    catch (e) { setError(e.message); } finally { setLoading(false); }
  };

  const handleEdit = log => {
    setEditRowNumber(log.rowNumber);
    setForm({
      date: log.date, driver: log.driver,
      startKm: log.startKm, endKm: log.endKm,
      revenue: log.revenue, fuel: log.fuel,
      expense: log.expense, note: log.note
    });
  };

  const filteredLogs = useMemo(() => {
    if (period === 'tumu') return logs;
    let start, end;
    if (period === 'gunluk') { start = isoToday(); end = isoToday(); }
    else if (period === 'haftalik') { const r = getWeekRange(); start = r.start; end = r.end; }
    else if (period === 'aylik') { const r = getMonthRange(); start = r.start; end = r.end; }
    else if (period === 'yillik') { const r = getYearRange(); start = r.start; end = r.end; }
    else if (period === 'ozel') { start = customStart; end = customEnd; }
    if (!start || !end) return logs;
    return logs.filter(l => l.date >= start && l.date <= end);
  }, [logs, period, customStart, customEnd]);

  const showCost = SHOW_COST_PERIODS.has(period);

  const stats = useMemo(() => {
    const drivers = {};
    let totalKm = 0, totalRevenue = 0, totalFuel = 0, totalExpense = 0;
    filteredLogs.forEach(log => {
      const km = toNum(log.endKm) - toNum(log.startKm);
      const rev = toNum(log.revenue);
      const fuel = toNum(log.fuel);
      const exp = toNum(log.expense);
      totalKm += km;
      totalRevenue += rev;
      totalFuel += fuel;
      totalExpense += exp;
      drivers[log.driver] = (drivers[log.driver] || 0) + rev * 0.3;
    });
    const totalDriverShare = Object.values(drivers).reduce((a, b) => a + b, 0);
    const net = totalRevenue - totalFuel - totalExpense - totalDriverShare;
    // Km başına yakıt maliyeti: toplam yakıt (₺) / toplam km
    const fuelCostPerKm = totalKm > 0 ? totalFuel / totalKm : 0;
    // Km başına kazanç: toplam ciro / toplam km
    const revenuePerKm = totalKm > 0 ? totalRevenue / totalKm : 0;
    // Km başına net kar: (ciro - yakıt - masraf - şoför payı) / toplam km
    const netPerKm = totalKm > 0 ? net / totalKm : 0;
    return { totalKm, totalRevenue, totalFuel, totalExpense, net, drivers, fuelCostPerKm, revenuePerKm, netPerKm };
  }, [filteredLogs]);

  const panelStyle = {
    minWidth: 220,
    border: '1px solid #ccc',
    padding: 16,
    borderRadius: 8,
    background: '#fafafa',
    alignSelf: 'flex-start'
  };

  const btnStyle = (active) => ({
    marginRight: 4, marginBottom: 4, padding: '4px 10px', cursor: 'pointer',
    fontWeight: active ? 'bold' : 'normal',
    background: active ? '#4a90d9' : '#e0e0e0',
    color: active ? '#fff' : '#000',
    border: 'none', borderRadius: 4
  });

  return (
    <div style={{ maxWidth: 1300, margin: 'auto', padding: 16 }}>
      <h2>Yaka Taksi Günlük Giriş</h2>
      {error && <p style={{ color: 'crimson' }}>{error}</p>}

      <form onSubmit={handleSubmit} style={{ marginBottom: 20, display: 'flex', flexWrap: 'wrap', gap: 6 }}>
        <input name="date" type="date" value={form.date} onChange={handleChange} required />
        <select name="driver" value={form.driver} onChange={handleChange}>
          <option>Vecdi</option>
          <option>Cengiz</option>
        </select>
        <input name="startKm" type="number" placeholder="Alınan Km (başlangıç)" value={form.startKm} onChange={handleChange} required style={{ width: 160 }} />
        <input name="endKm" type="number" placeholder="Bırakılan Km (bitiş)" value={form.endKm} onChange={handleChange} required style={{ width: 160 }} />
        {form.startKm && form.endKm && (
          <span style={{ lineHeight: '28px', color: '#555' }}>
            Günlük Km: <strong>{Math.max(0, toNum(form.endKm) - toNum(form.startKm))}</strong>
          </span>
        )}
        <input name="revenue" type="number" placeholder="Ciro (₺)" value={form.revenue} onChange={handleChange} required />
        <input name="fuel" type="number" placeholder="Yakıt (₺)" value={form.fuel} onChange={handleChange} />
        <input name="expense" type="number" placeholder="Diğer Masraf (₺)" value={form.expense} onChange={handleChange} />
        <input name="note" placeholder="Not" value={form.note} onChange={handleChange} />
        <button type="submit" disabled={loading} style={{ padding: '4px 16px' }}>{editRowNumber ? 'Güncelle' : 'Kaydet'}</button>
        {editRowNumber && (
          <button type="button" onClick={() => { setEditRowNumber(null); setForm(emptyForm); }}>Vazgeç</button>
        )}
      </form>

      <div style={{ display: 'flex', gap: 20, alignItems: 'flex-start', flexWrap: 'wrap' }}>

        {/* Tablo */}
        <div style={{ flex: 1, overflowX: 'auto', minWidth: 0 }}>
          <h3 style={{ marginTop: 0 }}>Kayıtlar {loading && '(yükleniyor...)'}</h3>
          <table border="1" style={{ borderCollapse: 'collapse', width: '100%', fontSize: 13 }}>
            <thead style={{ background: '#f0f0f0' }}>
              <tr>
                <th style={{ padding: '4px 6px' }}>Tarih</th>
                <th>Şoför</th>
                <th>Alınan Km</th>
                <th>Bırakılan Km</th>
                <th>Günlük Km</th>
                <th>Ciro</th>
                <th>Yakıt</th>
                <th>Masraf</th>
                <th>Not</th>
                <th>Şoför Payı</th>
                <th title="Ciro / Günlük Km">₺/Km</th>
                <th>İşlem</th>
              </tr>
            </thead>
            <tbody>
              {logs.map(log => {
                const dailyKm = toNum(log.endKm) - toNum(log.startKm);
                return (
                  <tr key={log.rowNumber}>
                    <td style={{ padding: '3px 6px' }}>{log.date}</td>
                    <td>{log.driver}</td>
                    <td>{log.startKm}</td>
                    <td>{log.endKm}</td>
                    <td>{dailyKm}</td>
                    <td>{log.revenue}</td>
                    <td>{log.fuel}</td>
                    <td>{log.expense}</td>
                    <td>{log.note}</td>
                    <td>{(toNum(log.revenue) * 0.3).toFixed(2)}</td>
                    <td>{dailyKm > 0 ? (toNum(log.revenue) / dailyKm).toFixed(2) : '-'}</td>
                    <td>
                      <button onClick={() => handleEdit(log)}>Düzenle</button>
                      <button onClick={() => handleDelete(log.rowNumber)} style={{ marginLeft: 4 }}>Sil</button>
                    </td>
                  </tr>
                );
              })}
              {!logs.length && !loading && <tr><td colSpan="12" style={{ textAlign: 'center', padding: 10 }}>Kayıt yok.</td></tr>}
            </tbody>
          </table>
        </div>

        {/* Özet Panel */}
        <div style={panelStyle}>
          <h3 style={{ marginTop: 0 }}>Özet</h3>
          <div style={{ marginBottom: 10 }}>
            {Object.keys(PERIOD_LABELS).map(p => (
              <button key={p} onClick={() => setPeriod(p)} style={btnStyle(period === p)}>
                {PERIOD_LABELS[p]}
              </button>
            ))}
          </div>
          {period === 'ozel' && (
            <div style={{ marginBottom: 10 }}>
              <div><label>Başlangıç: <input type="date" value={customStart} onChange={e => setCustomStart(e.target.value)} /></label></div>
              <div style={{ marginTop: 4 }}><label>Bitiş: <input type="date" value={customEnd} onChange={e => setCustomEnd(e.target.value)} /></label></div>
            </div>
          )}
          {period === 'gunluk' && (
            <p style={{ fontSize: 13, color: '#888', margin: '4px 0 8px' }}>
              Yakıt ve masraf hesabı günlük gösterilmez.<br />Haftalık, aylık veya yıllık seçin.
            </p>
          )}
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 14 }}>
            <tbody>
              <tr><td>Toplam Km</td><td style={{ textAlign: 'right' }}><strong>{stats.totalKm.toLocaleString('tr-TR')} km</strong></td></tr>
              <tr><td>Toplam Ciro</td><td style={{ textAlign: 'right' }}><strong>{stats.totalRevenue.toLocaleString('tr-TR', { minimumFractionDigits: 2 })} ₺</strong></td></tr>
              <tr><td title="Toplam ciro / toplam km">Km Başı Kazanç</td><td style={{ textAlign: 'right' }}>{stats.revenuePerKm > 0 ? stats.revenuePerKm.toFixed(2) + ' ₺/km' : '-'}</td></tr>
              {showCost && <>
                <tr><td>Toplam Yakıt</td><td style={{ textAlign: 'right', color: '#c00' }}>{stats.totalFuel.toLocaleString('tr-TR', { minimumFractionDigits: 2 })} ₺</td></tr>
                <tr><td title="Toplam yakıt (₺) / toplam km">Km Başı Yakıt</td><td style={{ textAlign: 'right', color: '#c00' }}>{stats.fuelCostPerKm > 0 ? stats.fuelCostPerKm.toFixed(2) + ' ₺/km' : '-'}</td></tr>
                <tr><td>Toplam Masraf</td><td style={{ textAlign: 'right', color: '#c00' }}>{stats.totalExpense.toLocaleString('tr-TR', { minimumFractionDigits: 2 })} ₺</td></tr>
                <tr style={{ borderTop: '1px solid #ccc' }}>
                  <td><strong>Kar / Zarar</strong></td>
                  <td style={{ textAlign: 'right', color: stats.net >= 0 ? 'green' : 'red' }}>
                    <strong>{stats.net.toLocaleString('tr-TR', { minimumFractionDigits: 2 })} ₺</strong>
                  </td>
                </tr>
                <tr>
                  <td title="(Ciro - Yakıt - Masraf - Şoför Payı) / Toplam Km"><strong>Km Başı Net Kar</strong></td>
                  <td style={{ textAlign: 'right', color: stats.netPerKm >= 0 ? 'green' : 'red' }}>
                    <strong>{stats.netPerKm !== 0 ? stats.netPerKm.toFixed(2) + ' ₺/km' : '-'}</strong>
                  </td>
                </tr>
              </>}
            </tbody>
          </table>
          {showCost && <>
            <hr />
            <h4 style={{ margin: '8px 0' }}>Şoför Kazançları</h4>
            {Object.keys(stats.drivers).length === 0 && <p style={{ color: '#888', fontSize: 13 }}>Kayıt yok.</p>}
            {Object.entries(stats.drivers).map(([driver, earnings]) => (
              <div key={driver} style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
                <span>{driver}</span>
                <strong>{earnings.toLocaleString('tr-TR', { minimumFractionDigits: 2 })} ₺</strong>
              </div>
            ))}
          </>}
        </div>
      </div>
    </div>
  );
}

export default App;
