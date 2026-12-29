'use client';

import { useEffect, useState } from 'react';
import { Eye, Plus, Upload } from 'lucide-react';

type CmsTab = 'shajrah' | 'lectures' | 'books' | 'wisdom' | 'announcements';

export default function CmsPage() {
  const [tab, setTab] = useState<CmsTab>('shajrah');
  const [cms, setCms] = useState<any>({ materials: [], lectures: [], books: [], announcements: [], dailyWisdom: [] });
  const [apps, setApps] = useState<any[]>([]);
  const [appId, setAppId] = useState('');
  const [preview, setPreview] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  // Unified form fields
  const [title, setTitle] = useState('');
  const [titleUr, setTitleUr] = useState('');
  const [body, setBody] = useState('');
  const [bodyUr, setBodyUr] = useState('');
  const [urlField, setUrlField] = useState('');
  const [speakerOrAuthor, setSpeakerOrAuthor] = useState('');
  const [category, setCategory] = useState('General');
  const [status, setStatus] = useState<'draft' | 'published'>('published');
  const [audioUrl, setAudioUrl] = useState('');
  const [isClassRecording, setIsClassRecording] = useState(false);
  const [uploadingFile, setUploadingFile] = useState(false);

  async function handleFileUpload(e: React.ChangeEvent<HTMLInputElement>, kind: 'book' | 'recording' | 'banner') {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingFile(true);
    setMsg(null);
    const activeApp = apps.find((a) => a.id === appId);
    const fd = new FormData();
    fd.append('file', file);
    fd.append('kind', kind);
    fd.append('appSlug', activeApp?.slug ?? 'tnm');
    const res = await fetch('/api/admin/cms/upload', { method: 'POST', body: fd });
    const json = await res.json();
    setUploadingFile(false);
    if (res.ok && json.url) {
      if (kind === 'recording') {
        setAudioUrl(json.url);
        setIsClassRecording(true);
      } else {
        setUrlField(json.url);
      }
      setMsg(`Uploaded ${kind} file cleanly to Supabase Storage.`);
    } else {
      setMsg(json.error ?? 'File upload failed');
    }
  }

  async function load() {
    const [cRes, aRes] = await Promise.all([fetch('/api/admin/cms'), fetch('/api/admin/applications')]);
    setCms(await cRes.json());
    const aJson = await aRes.json();
    setApps(aJson.applications ?? []);
    if (aJson.applications?.[0]?.id) {
      setAppId((prev) => prev || aJson.applications[0].id);
    }
  }

  useEffect(() => {
    load();
  }, []);

  async function handlePublish(e: React.FormEvent) {
    e.preventDefault();
    setMsg(null);

    let table = 'learning_materials';
    let payload: Record<string, unknown> = {};

    if (tab === 'shajrah') {
      table = 'learning_materials';
      payload = {
        application_id: appId,
        material_type: 'shajrah',
        title,
        title_ur: titleUr || null,
        slug: `${title.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-${Date.now()}`,
        language: 'en',
        content_markdown: body,
        status,
        published_at: status === 'published' ? new Date().toISOString() : null,
      };
    } else if (tab === 'lectures') {
      table = 'lectures';
      const ytMatch = urlField.match(/(?:v=|youtu\.be\/)([a-zA-Z0-9_-]{11})/);
      payload = {
        application_id: appId,
        category: isClassRecording ? 'Class Recordings' : category,
        title,
        title_ur: titleUr || null,
        speaker: speakerOrAuthor || 'Authorised Speaker',
        video_url: urlField || audioUrl,
        youtube_id: ytMatch?.[1] ?? null,
        audio_url: audioUrl || null,
        is_class_recording: isClassRecording,
        description: body,
        status,
        published_at: status === 'published' ? new Date().toISOString() : null,
      };
    } else if (tab === 'books') {
      table = 'books';
      payload = {
        application_id: appId,
        category,
        title,
        title_ur: titleUr || null,
        author: speakerOrAuthor || null,
        pdf_url: urlField,
        description: body,
        status,
      };
    } else if (tab === 'wisdom') {
      table = 'daily_wisdom';
      payload = {
        application_id: appId,
        wisdom_date: new Date().toISOString().slice(0, 10),
        title,
        body_en: body,
        body_ur: bodyUr || null,
        source_reference: speakerOrAuthor || null,
        status,
      };
    } else if (tab === 'announcements') {
      table = 'announcements';
      payload = {
        application_id: appId,
        title,
        title_ur: titleUr || null,
        body,
        body_ur: bodyUr || null,
        banner_url: urlField || null,
        status,
      };
    }

    const res = await fetch('/api/admin/cms', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ table, payload }),
    });
    const json = await res.json();
    if (res.ok) {
      setMsg(`Saved to ${table} (${status}).`);
      setTitle('');
      setTitleUr('');
      setBody('');
      setBodyUr('');
      setUrlField('');
      load();
    } else {
      setMsg(json.error ?? 'Error saving content');
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-serif text-2xl font-bold text-[#18251D]">Spiritual Learning Library CMS</h1>
          <p className="text-sm text-[#68756C]">
            Author and publish Shajrah Tayyibah, Bayans, PDF Books, Daily Wisdom, and Announcements
          </p>
        </div>
        <button onClick={() => setPreview(!preview)} className="tnm-btn-outline">
          <Eye className="h-4 w-4" /> {preview ? 'Hide Live Preview' : 'Show Live Preview'}
        </button>
      </div>

      <div className="flex flex-wrap gap-2">
        {([
          ['shajrah', 'Shajrah Tayyibah'],
          ['lectures', 'Bayans & Lectures'],
          ['books', 'Books (PDF)'],
          ['wisdom', 'Daily Wisdom'],
          ['announcements', 'Announcements'],
        ] as [CmsTab, string][]).map(([key, label]) => (
          <button
            key={key}
            onClick={() => setTab(key)}
            className={`rounded-xl px-4 py-2 text-xs font-semibold ${
              tab === key ? 'bg-[#005522] text-white' : 'bg-white border border-[#DCE5DD] text-[#18251D]'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {msg && <div className="rounded-xl bg-[#E8F4E9] px-4 py-3 text-sm text-[#005522]">{msg}</div>}

      <div className={`grid grid-cols-1 ${preview ? 'lg:grid-cols-2' : ''} gap-6`}>
        <form onSubmit={handlePublish} className="tnm-card p-5 space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <select value={appId} onChange={(e) => setAppId(e.target.value)} className="tnm-input" required>
              {apps.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
            </select>
            <select value={status} onChange={(e) => setStatus(e.target.value as 'draft' | 'published')} className="tnm-input">
              <option value="published">Publish Immediately</option>
              <option value="draft">Save as Draft</option>
            </select>
          </div>

          <input required placeholder="Title (English)" value={title} onChange={(e) => setTitle(e.target.value)} className="tnm-input" />
          <input placeholder="Title (Urdu - optional)" dir="rtl" value={titleUr} onChange={(e) => setTitleUr(e.target.value)} className="tnm-input text-right" />

          {(tab === 'lectures' || tab === 'books') && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <input placeholder="Category" value={category} onChange={(e) => setCategory(e.target.value)} className="tnm-input" />
              <input
                placeholder={tab === 'lectures' ? 'Speaker Name' : 'Author Name'}
                value={speakerOrAuthor}
                onChange={(e) => setSpeakerOrAuthor(e.target.value)}
                className="tnm-input"
              />
            </div>
          )}

          {(tab === 'lectures' || tab === 'books' || tab === 'announcements') && (
            <div className="space-y-2">
              <div className="flex flex-col sm:flex-row gap-2">
                <input
                  required={tab === 'books' || (tab === 'lectures' && !audioUrl)}
                  placeholder={
                    tab === 'lectures'
                      ? 'YouTube / Video URL (or upload Class Recording Audio below)'
                      : tab === 'books'
                      ? 'PDF Storage URL (or upload PDF)'
                      : 'Banner Image URL (optional)'
                  }
                  value={urlField}
                  onChange={(e) => setUrlField(e.target.value)}
                  className="tnm-input flex-1"
                />
                <label className="tnm-btn-outline cursor-pointer shrink-0">
                  <Upload className="h-4 w-4" />
                  {uploadingFile ? 'Uploading...' : tab === 'books' ? 'Upload PDF' : tab === 'lectures' ? 'Upload Audio/MP4' : 'Upload Banner'}
                  <input
                    type="file"
                    accept={
                      tab === 'books'
                        ? 'application/pdf'
                        : tab === 'lectures'
                        ? 'audio/mpeg,audio/mp4,audio/wav,video/mp4'
                        : 'image/png,image/jpeg,image/webp'
                    }
                    className="hidden"
                    onChange={(e) =>
                      handleFileUpload(e, tab === 'books' ? 'book' : tab === 'lectures' ? 'recording' : 'banner')
                    }
                  />
                </label>
              </div>
              {tab === 'lectures' && (
                <div className="flex flex-wrap items-center gap-3 text-xs text-[#68756C]">
                  <label className="flex items-center gap-1.5 font-medium text-[#18251D]">
                    <input
                      type="checkbox"
                      checked={isClassRecording}
                      onChange={(e) => setIsClassRecording(e.target.checked)}
                    />
                    Mark as Recorded Live Class
                  </label>
                  {audioUrl && <span className="text-[#005522] font-semibold">Audio/Recording attached</span>}
                </div>
              )}
            </div>
          )}

          <textarea
            rows={5}
            required
            placeholder="Authorised content (English / Markdown)..."
            value={body}
            onChange={(e) => setBody(e.target.value)}
            className="tnm-input"
          />

          {(tab === 'wisdom' || tab === 'announcements') && (
            <textarea
              rows={3}
              dir="rtl"
              placeholder="Urdu content (optional)..."
              value={bodyUr}
              onChange={(e) => setBodyUr(e.target.value)}
              className="tnm-input text-right"
            />
          )}

          <button type="submit" className="tnm-btn-primary">
            <Plus className="h-4 w-4" /> Save & {status === 'published' ? 'Publish' : 'Store Draft'}
          </button>
        </form>

        {preview && (
          <div className="tnm-card p-6 bg-[#FFFDF5] border-[#D6A326]/40">
            <div className="text-xs font-semibold uppercase tracking-wider text-[#D6A326] mb-2">
              Live Mobile Member Preview
            </div>
            <h3 className="font-serif text-xl font-bold text-[#005522]">{title || 'Untitled Entry'}</h3>
            {titleUr && <h4 className="text-lg text-[#18251D] mt-1 text-right" dir="rtl">{titleUr}</h4>}
            <p className="mt-4 text-sm whitespace-pre-wrap text-[#18251D] leading-relaxed">
              {body || 'Content preview will appear here as you type...'}
            </p>
            {bodyUr && (
              <p className="mt-4 text-base text-right text-[#18251D] leading-loose border-t border-[#DCE5DD] pt-4" dir="rtl">
                {bodyUr}
              </p>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
