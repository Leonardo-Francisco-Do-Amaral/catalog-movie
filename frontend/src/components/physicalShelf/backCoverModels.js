export const BACK_COVER_MODELS = [
  { id: 'sony_awards', label: '1. Sony / Premiação' },
  { id: 'fox_epic', label: '2. Fox Épico' },
  { id: 'searchlight_retro', label: '3. Searchlight Retrô' },
  { id: 'marvel_comics', label: '4. Marvel / HQs' },
  { id: 'blumhouse_terror', label: '5. Terror' },
];

export function resolveDefaultBackCoverModel(item, film) {
  const studios = (film?.studios || []).join(' ').toLowerCase();
  const genres = (film?.genres || []).join(' ').toLowerCase();
  const title = String(film?.title || item?.displayTitle || '').toLowerCase();

  if (
    studios.includes('marvel') ||
    studios.includes('dc ') ||
    title.includes('deadpool') ||
    title.includes('shang-chi') ||
    title.includes('x-men') ||
    title.includes('wolverine') ||
    title.includes('batman') ||
    title.includes('supergirl')
  ) {
    return 'marvel_comics';
  }
  if (studios.includes('searchlight') || title.includes('jojo rabbit')) return 'searchlight_retro';
  if (studios.includes('blumhouse') || genres.includes('terror')) {
    return 'blumhouse_terror';
  }
  if (
    studios.includes('columbia') ||
    studios.includes('sony') ||
    title.includes('django') ||
    title.includes('tão forte') ||
    title.includes('forrest gump')
  ) {
    return 'sony_awards';
  }

  if (item?.category === 'dvd_original') return 'sony_awards';
  return 'fox_epic';
}
