import { getData } from '../../../api/http';
import { array, each, flag, num, optStr, record, str } from '../../../api/guards';
import { storageUrl } from '../../../lib/env';

/*
 * Public content endpoints (aigma-backend routes/api.php — verified against the live API, Nov 2026):
 *   GET /api/download-materials      Material::where(isActive)            → Material[]
 *   GET /api/material-types          MaterialTypes                        → MaterialType[]
 *   GET /api/download-user-guide     latest active material of type 1     → Material | null
 *   GET /api/blogs-frontend?page=N   published blogs, paginated (10)      → Laravel paginator
 *   GET /api/blogs/{id}              blog detail                          → Blog
 *   GET /api/student-feedback-list   grouped by type ("Score Card", …)    → Record<type, Feedback[]>
 * All return `{ status, message, data }`; file fields are paths under /storage.
 */

// ---------- Materials ----------
export type MaterialType = { id: number; name: string };
export type Material = { id: number; name: string; typeId: number; fileUrl: string; vipOnly: boolean; createdAt?: Date };

const toDate = (v: unknown) => { const s = optStr(v); const d = s ? new Date(s) : undefined; return d && !Number.isNaN(d.getTime()) ? d : undefined; };

const toMaterial = (v: unknown): Material => {
  const r = record(v);
  return {
    id: num(r.id), name: str(r.name), typeId: num(r.material_type_id),
    fileUrl: storageUrl(str(r.url)),
    vipOnly: optStr(r.target_user_type) === 'VIP',
    createdAt: toDate(r.created_at),
  };
};

export const fetchMaterials = () => getData('download-materials', d => each(d, toMaterial));
export const fetchMaterialTypes = () => getData('material-types', d => each(d, v => { const r = record(v); return { id: num(r.id), name: str(r.name) }; }));
export const fetchUserGuide = () => getData('download-user-guide', d => (d == null ? null : toMaterial(d)));

// ---------- Blog ----------
export type BlogPost = {
  id: number; title: string; html: string; imageUrl?: string; youtubeUrl?: string; publishedAt?: Date;
};
export type BlogPage = { posts: BlogPost[]; page: number; lastPage: number; total: number };

const toBlog = (v: unknown): BlogPost => {
  const r = record(v);
  const image = optStr(r.image);
  return {
    id: num(r.id), title: str(r.title), html: optStr(r.content) ?? '',
    // The website loads blog images from /storage/blog/<image>.
    imageUrl: image ? (/^https?:\/\//.test(image) ? image : storageUrl(`blog/${image}`)) : undefined,
    youtubeUrl: optStr(r.youtube_url),
    publishedAt: toDate(r.created_at),
  };
};

export const fetchBlogPage = (page: number) => getData(`blogs-frontend?page=${page}`, d => {
  const r = record(d);
  return { posts: each(r.data, toBlog), page: num(r.current_page), lastPage: num(r.last_page), total: num(r.total) } satisfies BlogPage;
});
export const fetchBlogPost = (id: number) => getData(`blogs/${id}`, toBlog);

// ---------- Student results ----------
export type ScoreCard = { id: number; name: string; imageUrl: string; description?: string };

export const fetchScoreCards = () => getData('student-feedback-list', d => {
  const groups = record(d);
  return Object.values(groups).flatMap(g => each(array(g), v => {
    const r = record(v);
    if (!flag(r.isActive)) throw new Error('inactive');
    // "Student Feedback" rows store a JSON array of images; use the first one.
    const raw = str(r.image);
    const first = raw.startsWith('[') ? str(array(JSON.parse(raw))[0]) : raw;
    return { id: num(r.id), name: str(r.name), imageUrl: storageUrl(first), description: optStr(r.description) } satisfies ScoreCard;
  }));
});
