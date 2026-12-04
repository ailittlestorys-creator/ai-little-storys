import { useState } from "react";
import { Plus, Trash2, Link as LinkIcon, Save } from "lucide-react";
import toast from "react-hot-toast";
import api from "../services/api";

interface LessonLink { title: string; url: string; }
interface Props { lessonId: string; initialLinks?: LessonLink[]; }

export default function LessonLinksEditor({ lessonId, initialLinks = [] }: Props) {
  const [links, setLinks] = useState<LessonLink[]>(initialLinks);
  const [saving, setSaving] = useState(false);

  const update = (index: number, field: keyof LessonLink, value: string) => {
    setLinks((current) => current.map((link, i) => i === index ? { ...link, [field]: value } : link));
  };

  const save = async () => {
    const clean = links.map((link) => ({ title: link.title.trim(), url: link.url.trim() })).filter((link) => link.title || link.url);
    if (clean.some((link) => !link.title || !/^https?:\/\//i.test(link.url))) {
      toast.error("Each link needs a title and a valid http/https URL");
      return;
    }
    setSaving(true);
    try {
      await api.put(`/content/lessons/${lessonId}`, { links: clean });
      setLinks(clean);
      toast.success("Lesson links saved");
    } catch (error: any) {
      toast.error(error.response?.data?.message || "Failed to save links");
    } finally { setSaving(false); }
  };

  return (
    <div className="lesson-links-editor" style={{ marginTop: 16, padding: 16, border: "1px solid #e2e8f0", borderRadius: 9 }}>
      <h3><LinkIcon size={17} /> Useful Links / Resources</h3>
      <p>Add downloadable files, reference websites, notes, or other resources for this lesson.</p>
      {links.map((link, index) => (
        <div key={index} style={{ display: "grid", gridTemplateColumns: "minmax(120px, 0.8fr) minmax(180px, 1.5fr) auto", gap: 8, marginBottom: 10 }}>
          <input value={link.title} onChange={(e) => update(index, "title", e.target.value)} placeholder="Link title" maxLength={100} />
          <input value={link.url} onChange={(e) => update(index, "url", e.target.value)} placeholder="https://example.com/resource" type="url" />
          <button type="button" className="cancel-edit-button" onClick={() => setLinks((current) => current.filter((_, i) => i !== index))}><Trash2 size={15} /> Remove</button>
        </div>
      ))}
      <div style={{ display: "flex", flexWrap: "wrap", gap: 10 }}>
        <button type="button" className="add-prompt-button" disabled={links.length >= 20} onClick={() => setLinks((current) => [...current, { title: "", url: "" }])}><Plus size={15} /> Add Link</button>
        <button type="button" className="admin-submit" disabled={saving} onClick={save}><Save size={15} /> {saving ? "Saving..." : "Save Links"}</button>
      </div>
    </div>
  );
}
