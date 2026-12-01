export type Artwork = {
  id: number;
  targetIndex: number;
  title: string;
  artist: string;
  technique: string | null;
  story: string;
  audioUrl: string | null;
};

export async function fetchArtworks(): Promise<Artwork[]> {
  const res = await fetch('/api/artworks');
  if (!res.ok) throw new Error(`GET /api/artworks: HTTP ${res.status}`);
  return res.json();
}
