import React, { useEffect, useState } from 'react';
import api from '../../services/api';

interface TopicItem { _id: string; name: string; nameVi: string; level: string; difficulty: string; isActive: boolean; sortOrder: number; }

export default function AdminTopics() {
  const [items, setItems] = useState<TopicItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState<Partial<TopicItem> & { description?: string; color?: string; icon?: string }>({ name: '', nameVi: '' });
  const [saving, setSaving] = useState(false);
  const [showGen, setShowGen] = useState(false);
  const [gen, setGen] = useState<{ name: string; level: 'A1'|'A2'|'B1'|'B2'|'C1'|'C2'; difficulty: 'easy'|'medium'|'hard'; count: number; mode: 'topic'|'level'; overwrite?: boolean }>({ name: '', level: 'A1', difficulty: 'easy', count: 30, mode: 'topic', overwrite: false });
  const [genTopicId, setGenTopicId] = useState<string>('');
  const [genBusy, setGenBusy] = useState(false);
  const [genMsg, setGenMsg] = useState<string | null>(null);
  const [manageOpenId, setManageOpenId] = useState<string | null>(null);
  const [vocabs, setVocabs] = useState<any[]>([]);
  const [vPage, setVPage] = useState(1);
  const [vTotal, setVTotal] = useState(0);
  const [vLimit] = useState(20);
  const [vSaving, setVSaving] = useState(false);
  const [vQuery, setVQuery] = useState('');
  const [vLevel, setVLevel] = useState<'all'|'A1'|'A2'|'B1'|'B2'|'C1'|'C2'>('all');
  const [vDiff, setVDiff] = useState<'all'|'beginner'|'intermediate'|'advanced'>('all');
  const [showVocabForm, setShowVocabForm] = useState(false);
  const [editingVocab, setEditingVocab] = useState<any|null>(null);
  const [vForm, setVForm] = useState({
    word: '', phonetic: '', partOfSpeech: 'noun',
    level: 'A1', difficulty: 'beginner',
    definition: '', viDefinition: '', example: '', viExample: '',
    synonyms: '' as string, antonyms: '' as string, tags: '' as string,
  });

  const load = async () => {
    setLoading(true);
    try {
      const res = await api.get('/admin/topics');
      setItems(res.data?.data || []);
    } finally { setLoading(false); }
  };

  useEffect(() => { load(); }, []);

  const loadVocabs = async (topicId: string, page = 1) => {
    const r = await api.get(`/admin/topics/${topicId}/vocabs`, { params: { page, limit: vLimit } });
    const d = r.data?.data || { items: [], total: 0, page: 1 };
    // áp dụng lọc phía client đơn giản trước (backend có thể bổ sung sau)
    let items = (d.items || []) as any[];
    if (vQuery.trim()) {
      const q = vQuery.toLowerCase();
      items = items.filter(x => x.word?.toLowerCase().includes(q) || (x.meanings?.[0]?.definition || '').toLowerCase().includes(q));
    }
    if (vLevel !== 'all') items = items.filter(x => (x.level || '').toUpperCase() === vLevel);
    if (vDiff !== 'all') items = items.filter(x => (x.difficulty || '') === vDiff);
    setVocabs(items);
    setVTotal(d.total || 0);
    setVPage(d.page || 1);
  };

  const create = async () => {
    setSaving(true);
    try {
      await api.post('/admin/topics', {
        name: form.name,
        nameVi: form.nameVi || form.name,
        level: form.level || 'A1',
        difficulty: form.difficulty || 'beginner',
        isActive: true,
        sortOrder: Number(form.sortOrder || 0),
        color: form.color || '#3B82F6',
        icon: form.icon || '📚',
      });
      setForm({ name: '', nameVi: '' });
      await load();
    } finally { setSaving(false); }
  };

  const toggleActive = async (id: string, isActive: boolean) => {
    setSaving(true);
    try {
      await api.patch(`/admin/topics/${id}`, { isActive: !isActive });
      await load();
    } finally { setSaving(false); }
  };

  const move = async (id: string, direction: 'up'|'down') => {
    const current = items.find(i=>i._id===id);
    if (!current) return;
    const newOrder = (current.sortOrder || 0) + (direction==='up' ? -1 : 1);
    setSaving(true);
    try {
      await api.patch(`/admin/topics/${id}`, { sortOrder: newOrder });
      await load();
    } finally { setSaving(false); }
  };

  const remove = async (id: string) => {
    if (!confirm('Xóa chủ đề này?')) return;
    setSaving(true);
    try {
      await api.delete(`/admin/topics/${id}`);
      await load();
    } finally { setSaving(false); }
  };

  const generate = async () => {
    setGenBusy(true);
    setGenMsg(null);
    try {
      // Nếu tên chủ đề trùng với một topic hiện có, truyền luôn topicId để lưu đúng chủ đề đó
      const matched = (gen.name || '').trim()
        ? items.find(i => i.name.toLowerCase() === String(gen.name).toLowerCase() || i.nameVi.toLowerCase() === String(gen.name).toLowerCase())
        : undefined;
      const body: any = { name: gen.name, level: gen.level, difficulty: gen.difficulty, count: gen.count, mode: gen.mode, overwrite: gen.overwrite === true };
      if (genTopicId) body.topicId = genTopicId; else if (matched?._id) body.topicId = matched._id;
      // Tăng timeout vì quá trình AI + dịch có thể lâu
      const r = await api.post('/admin/topics/generate-vocabulary', body, { timeout: 120000 });
      const s = r.data?.data;
      setGenMsg(`Tạo xong: ${s?.successfulWords || 0}/${s?.totalWords || 0} từ trong ${Math.round((s?.duration||0)/1000)}s`);
      await load();
    } catch (e: any) {
      // Nếu client timeout nhưng server vẫn xử lý xong, hướng dẫn người dùng refresh
      const msg = String(e?.message||'');
      if (msg.toLowerCase().includes('timeout') || msg.toLowerCase().includes('kết nối quá chậm')) {
        setGenMsg('Yêu cầu có thể đã hoàn tất trên server. Vui lòng tải lại danh sách chủ đề sau 10-20 giây để kiểm tra.');
      } else {
        setGenMsg(e?.message || 'Tạo thất bại');
      }
    } finally { setGenBusy(false); }
  };

  const addVocab = async (topicId: string) => {
    // Mở form đẹp thay cho prompt
    openAddDetailed(topicId);
  };

  const editVocab = async (item: any) => {
    // Dùng form chi tiết thay cho prompt
    openEditDetailed(item);
  };

  const deleteVocab = async (item: any) => {
    if (!confirm(`Xóa từ "${item.word}"?`)) return;
    setVSaving(true);
    try {
      await api.delete(`/admin/vocabulary/${item._id}`);
      if (manageOpenId) await loadVocabs(manageOpenId, 1);
    } finally { setVSaving(false); }
  };

  const openAddDetailed = (topicId: string) => {
    setEditingVocab({ _topicId: topicId });
    setVForm({ word: '', phonetic: '', partOfSpeech: 'noun', level: 'A1', difficulty: 'beginner', definition: '', viDefinition: '', example: '', viExample: '', synonyms: '', antonyms: '', tags: '' });
    setShowVocabForm(true);
  };

  const openEditDetailed = (v: any) => {
    setEditingVocab(v);
    const m = (v.meanings || [])[0] || {};
    setVForm({
      word: v.word || '', phonetic: v.phonetic || '', partOfSpeech: m.partOfSpeech || 'noun',
      level: v.level || 'A1', difficulty: v.difficulty || 'beginner',
      definition: m.definition || '', viDefinition: (m.vi?.definition) || '', example: m.example || '', viExample: (m.vi?.example) || '',
      synonyms: (v.synonyms || []).join(', '), antonyms: (v.antonyms || []).join(', '), tags: (v.tags || []).join(', '),
    });
    setShowVocabForm(true);
  };

  const submitVocabForm = async () => {
    if (!manageOpenId) return;
    setVSaving(true);
    try {
      const payload: any = {
        word: vForm.word.trim(),
        phonetic: vForm.phonetic.trim(),
        level: vForm.level,
        difficulty: vForm.difficulty,
        meanings: [{
          partOfSpeech: vForm.partOfSpeech,
          definition: vForm.definition,
          example: vForm.example || undefined,
          vi: { definition: vForm.viDefinition, example: vForm.viExample || undefined }
        }],
        synonyms: vForm.synonyms.split(',').map(s=>s.trim()).filter(Boolean),
        antonyms: vForm.antonyms.split(',').map(s=>s.trim()).filter(Boolean),
        tags: vForm.tags.split(',').map(s=>s.trim()).filter(Boolean),
      };
      if (editingVocab && editingVocab._id) {
        await api.patch(`/admin/vocabulary/${editingVocab._id}`, payload);
      } else {
        await api.post(`/admin/topics/${editingVocab._topicId || manageOpenId}/vocabs`, payload);
      }
      setShowVocabForm(false);
      await loadVocabs(manageOpenId, 1);
    } finally { setVSaving(false); }
  };

  return (
    <div>
      <h1 className="text-2xl font-black mb-4">Quản lý chủ đề</h1>

      <div className="bg-white rounded-2xl border p-4 mb-4 grid grid-cols-1 md:grid-cols-3 gap-3">
        <input value={form.name||''} onChange={e=>setForm(f=>({...f, name:e.target.value}))} placeholder="Tên (EN)" className="input-base" />
        <input value={form.nameVi||''} onChange={e=>setForm(f=>({...f, nameVi:e.target.value}))} placeholder="Tên (VI)" className="input-base" />
        <div className="flex gap-2">
          <select value={form.level||'A1'} onChange={e=>setForm(f=>({...f, level:e.target.value}))} className="border rounded px-2">
            {['A1','A2','B1','B2','C1','C2'].map(l=> <option key={l} value={l}>{l}</option>)}
          </select>
          <select value={form.difficulty||'beginner'} onChange={e=>setForm(f=>({...f, difficulty:e.target.value}))} className="border rounded px-2">
            {['beginner','intermediate','advanced'].map(d=> <option key={d} value={d}>{d}</option>)}
          </select>
          <button onClick={create} disabled={saving || !(form.name && form.nameVi)} className="btn btn-primary">Thêm</button>
        </div>
      </div>

      <div className="bg-white rounded-2xl border">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b bg-gray-50">
              <th className="text-left p-3">Tên</th>
              <th className="text-left p-3">Level</th>
              <th className="text-left p-3">Độ khó</th>
              <th className="text-left p-3">Trạng thái</th>
              <th className="text-left p-3">Hành động</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr><td className="p-3" colSpan={5}>Đang tải...</td></tr>
            ) : items.length === 0 ? (
              <tr><td className="p-3" colSpan={5}>Không có dữ liệu</td></tr>
            ) : items.map(t => (
              <tr key={t._id} className="border-t">
                <td className="p-3">{t.name} <span className="text-gray-500">/ {t.nameVi}</span></td>
                <td className="p-3"><span className="px-2 py-1 rounded-full text-xs bg-blue-100 text-blue-700 font-semibold">{t.level}</span></td>
                <td className="p-3"><span className={`px-2 py-1 rounded-full text-xs font-semibold ${t.difficulty==='advanced'?'bg-red-100 text-red-700':t.difficulty==='intermediate'?'bg-amber-100 text-amber-700':'bg-emerald-100 text-emerald-700'}`}>{t.difficulty}</span></td>
                <td className="p-3"><span className={`px-2 py-1 rounded-full text-xs font-semibold ${t.isActive?'bg-emerald-100 text-emerald-700':'bg-gray-100 text-gray-700'}`}>{t.isActive ? 'Hoạt động' : 'Ẩn'}</span></td>
                <td className="p-3 flex gap-2">
                  <button onClick={()=>move(t._id,'up')} disabled={saving} className="btn">⬆️</button>
                  <button onClick={()=>move(t._id,'down')} disabled={saving} className="btn">⬇️</button>
                  <button onClick={()=>toggleActive(t._id, t.isActive)} disabled={saving} className="btn">{t.isActive ? 'Ẩn' : 'Hiện'}</button>
                  <button onClick={()=>remove(t._id)} disabled={saving} className="btn text-red-600">Xóa</button>
                  <button onClick={async()=>{ setManageOpenId(t._id); await loadVocabs(t._id, 1); }} className="btn text-blue-600">Quản lý từ</button>
                  <a className="btn text-emerald-700" href={`${import.meta.env.VITE_API_BASE_URL || 'http://localhost:3000'}/api/admin/topics/${t._id}/vocabs/export`} target="_blank" rel="noreferrer">Export CSV</a>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Modal manage vocabularies */}
      {manageOpenId && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50">
          <div className="bg-white rounded-2xl w-full max-w-4xl p-6 border">
            <div className="flex items-center justify-between mb-4">
              <div className="text-xl font-bold">Quản lý từ vựng</div>
              <div className="flex gap-2">
                <button onClick={()=>addVocab(manageOpenId)} disabled={vSaving} className="btn btn-primary">+ Thêm từ</button>
                <button onClick={()=>setManageOpenId(null)} className="btn">Đóng</button>
              </div>
            </div>
            <div className="mb-3 flex flex-wrap gap-2 items-center">
              <input value={vQuery} onChange={e=>setVQuery(e.target.value)} placeholder="Tìm từ/định nghĩa..." className="border rounded px-3 py-2 flex-1 min-w-[180px]" />
              <select value={vLevel} onChange={e=>setVLevel(e.target.value as any)} className="border rounded px-2 py-2">
                {['all','A1','A2','B1','B2','C1','C2'].map(x=> <option key={x} value={x}>{x==='all'?'CEFR: tất cả':x}</option>)}
              </select>
              <select value={vDiff} onChange={e=>setVDiff(e.target.value as any)} className="border rounded px-2 py-2">
                {['all','beginner','intermediate','advanced'].map(x=> <option key={x} value={x}>{x==='all'?'Độ khó: tất cả':x}</option>)}
              </select>
              <button onClick={()=> manageOpenId && loadVocabs(manageOpenId, 1)} className="btn">Lọc</button>
            </div>
            <div className="border rounded divide-y max-h-[60vh] overflow-auto">
              {vocabs.map(v => (
                <div key={v._id} className="p-3 flex items-center justify-between">
                  <div>
                    <div className="font-semibold">{v.word}</div>
                    <div className="text-sm text-gray-600 line-clamp-1">{v.meanings?.[0]?.definition}</div>
                  </div>
                  <div className="flex gap-2">
                    <button onClick={()=>editVocab(v)} disabled={vSaving} className="btn">Sửa</button>
                    <button onClick={()=>deleteVocab(v)} disabled={vSaving} className="btn text-red-600">Xóa</button>
                  </div>
                </div>
              ))}
            </div>
            <div className="flex items-center justify-between mt-3">
              <div className="text-sm text-gray-600">Tổng: {vTotal}</div>
              <div className="flex gap-2">
                <button className="btn" disabled={vPage<=1} onClick={()=>loadVocabs(manageOpenId, vPage-1)}>←</button>
                <div className="px-3 py-1 text-sm">Trang {vPage}/{Math.max(1, Math.ceil(vTotal/vLimit))}</div>
                <button className="btn" disabled={vPage>=Math.max(1, Math.ceil(vTotal/vLimit))} onClick={()=>loadVocabs(manageOpenId, vPage+1)}>→</button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Modal generate vocabulary */}
      {showGen && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50">
          <div className="bg-white rounded-2xl w-full max-w-lg p-6 border">
            <div className="flex items-center justify-between mb-4">
              <div className="text-xl font-bold">Sinh từ vựng theo chủ đề</div>
              <button onClick={()=>setShowGen(false)} className="text-gray-600">✕</button>
            </div>
            <div className="space-y-3">
              <input className="input-base" placeholder="Tên chủ đề (EN)" value={gen.name} onChange={e=>setGen(g=>({...g, name:e.target.value}))} />
              <div className="flex gap-2 items-center">
                <span className="text-sm text-gray-600">Gắn vào:</span>
                <select className="border rounded px-2 py-2 flex-1" value={genTopicId} onChange={e=>setGenTopicId(e.target.value)}>
                  <option value="">(Chọn chủ đề hiện có – khuyến nghị)</option>
                  {items.map(it => (
                    <option key={it._id} value={it._id}>{it.nameVi || it.name}</option>
                  ))}
                </select>
              </div>
              <div className="flex gap-2">
                <select className="border rounded px-2 py-2" value={gen.level} onChange={e=>setGen(g=>({...g, level: e.target.value as any}))}>
                  {['A1','A2','B1','B2','C1','C2'].map(l=> <option key={l} value={l}>{l}</option>)}
                </select>
                <select className="border rounded px-2 py-2" value={gen.difficulty} onChange={e=>setGen(g=>({...g, difficulty: e.target.value as any}))}>
                  {['easy','medium','hard'].map(d=> <option key={d} value={d}>{d}</option>)}
                </select>
                <input type="number" min={5} max={100} className="border rounded px-2 py-2 w-24" value={gen.count} onChange={e=>setGen(g=>({...g, count: Math.max(5, Math.min(100, parseInt(e.target.value||'30')))}))} />
              </div>
              <label className="flex items-center gap-2 text-sm text-gray-700">
                <input type="checkbox" checked={!!gen.overwrite} onChange={e=>setGen(g=>({...g, overwrite: e.target.checked}))} />
                Ghi đè nếu từ đã tồn tại trong chủ đề
              </label>
              <div className="flex gap-2">
                <label className={`px-3 py-2 rounded border cursor-pointer ${gen.mode==='topic'?'bg-blue-50 border-blue-300 text-blue-700':'border-gray-300'}`}>
                  <input type="radio" className="mr-1" checked={gen.mode==='topic'} onChange={()=>setGen(g=>({...g, mode:'topic'}))} />Theo chủ đề
                </label>
                <label className={`px-3 py-2 rounded border cursor-pointer ${gen.mode==='level'?'bg-blue-50 border-blue-300 text-blue-700':'border-gray-300'}`}>
                  <input type="radio" className="mr-1" checked={gen.mode==='level'} onChange={()=>setGen(g=>({...g, mode:'level'}))} />Theo level
                </label>
              </div>
              <div className="flex items-center gap-2">
                <button onClick={generate} disabled={genBusy || !gen.name} className="btn btn-primary">{genBusy ? 'Đang sinh...' : 'Sinh từ vựng'}</button>
                <button onClick={()=>setShowGen(false)} className="btn">Đóng</button>
              </div>
              {genMsg && <div className="text-sm text-gray-700 bg-gray-50 border rounded p-2">{genMsg}</div>}
            </div>
          </div>
        </div>
      )}

      {/* Modal vocab detailed form */}
      {showVocabForm && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50">
          <div className="bg-white rounded-2xl w-full max-w-2xl p-6 border">
            <div className="flex items-center justify-between mb-4">
              <div className="text-xl font-bold">{editingVocab?._id ? 'Sửa từ vựng' : 'Thêm từ vựng'}</div>
              <button onClick={()=>setShowVocabForm(false)} className="btn">✕</button>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <input className="input-base" placeholder="Từ (EN)" value={vForm.word} onChange={e=>setVForm(f=>({...f, word:e.target.value}))} />
              <input className="input-base" placeholder="IPA /phonetic/" value={vForm.phonetic} onChange={e=>setVForm(f=>({...f, phonetic:e.target.value}))} />
              <input className="input-base" placeholder="Từ loại (noun, verb, ...)" value={vForm.partOfSpeech} onChange={e=>setVForm(f=>({...f, partOfSpeech:e.target.value}))} />
              <div className="flex gap-2">
                <select className="border rounded px-2 flex-1" value={vForm.level} onChange={e=>setVForm(f=>({...f, level:e.target.value}))}>
                  {['A1','A2','B1','B2','C1','C2'].map(l=> <option key={l} value={l}>{l}</option>)}
                </select>
                <select className="border rounded px-2 flex-1" value={vForm.difficulty} onChange={e=>setVForm(f=>({...f, difficulty:e.target.value}))}>
                  {['beginner','intermediate','advanced'].map(d=> <option key={d} value={d}>{d}</option>)}
                </select>
              </div>
              <textarea className="input-base md:col-span-2" placeholder="Định nghĩa (EN)" value={vForm.definition} onChange={e=>setVForm(f=>({...f, definition:e.target.value}))} />
              <textarea className="input-base md:col-span-2" placeholder="Định nghĩa (VI)" value={vForm.viDefinition} onChange={e=>setVForm(f=>({...f, viDefinition:e.target.value}))} />
              <textarea className="input-base md:col-span-2" placeholder="Ví dụ (EN)" value={vForm.example} onChange={e=>setVForm(f=>({...f, example:e.target.value}))} />
              <textarea className="input-base md:col-span-2" placeholder="Ví dụ (VI)" value={vForm.viExample} onChange={e=>setVForm(f=>({...f, viExample:e.target.value}))} />
              <input className="input-base md:col-span-2" placeholder="Synonyms (phân tách bằng dấu phẩy)" value={vForm.synonyms} onChange={e=>setVForm(f=>({...f, synonyms:e.target.value}))} />
              <input className="input-base md:col-span-2" placeholder="Antonyms (phân tách bằng dấu phẩy)" value={vForm.antonyms} onChange={e=>setVForm(f=>({...f, antonyms:e.target.value}))} />
              <input className="input-base md:col-span-2" placeholder="Tags (phân tách bằng dấu phẩy)" value={vForm.tags} onChange={e=>setVForm(f=>({...f, tags:e.target.value}))} />
            </div>
            <div className="mt-4 flex gap-2 justify-end">
              <button onClick={()=>setShowVocabForm(false)} className="btn">Hủy</button>
              <button onClick={submitVocabForm} disabled={vSaving || !vForm.word.trim()} className="btn btn-primary">Lưu</button>
            </div>
          </div>
        </div>
      )}

      {/* Floating button open modal */}
      <button onClick={()=>setShowGen(true)} className="fixed right-6 bottom-6 px-4 py-3 rounded-full shadow-lg bg-blue-600 text-white font-semibold">+ Sinh từ vựng</button>
    </div>
  );
}


