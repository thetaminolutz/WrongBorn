// What the Copy button copies. How a video is written and made stands in film/README.md; the prompt only says which one.
export const TOPICS = [
  ['family', 'Family secrets'], ['love', 'Love & weddings'], ['death', 'Death & funerals'], ['spirits', 'Spirits & curses'], ['kids', 'Childhood & school'], ['jobs', 'Strange jobs'],
  ['laws', 'Strange laws'], ['beauty', 'Beauty & body'], ['food', 'Food & hunger'], ['money', 'Money & debt'], ['outcasts', 'Outcasts'], ['cities', 'Lonely cities'],
].map(([id, name]) => ({ id, name }));
export const REGIONS = [
  ['east-asia', 'East Asia'], ['southeast-asia', 'Southeast Asia'], ['south-asia', 'South Asia'], ['middle-east', 'Middle East'], ['africa', 'Africa'], ['europe', 'Europe'],
  ['north-america', 'North America'], ['latin-america', 'Latin America'], ['islands', 'Pacific & islands'],
].map(([id, name]) => ({ id, name }));

const read = (key) => { try { return JSON.parse(localStorage.getItem(key)) || []; } catch { return []; } };
// One at random, but none of the last ones
function fresh(list, key, rest) {
  const last = read(key), free = list.filter((x) => !last.includes(x.id)), pick = free[Math.floor(Math.random() * free.length)];
  used(pick, key, rest);
  return pick;
}
const used = (x, key, rest) => localStorage.setItem(key, JSON.stringify([x.id, ...read(key).filter((id) => id !== x.id)].slice(0, rest)));

// topic, region: an id, or '' for a surprise
export function videoPrompt(topic, region) {
  const own = TOPICS.find((x) => x.id === topic), place = REGIONS.find((x) => x.id === region);
  const t = own || fresh(TOPICS, 'wrongborn.topics', 7), r = place || fresh(REGIONS, 'wrongborn.regions', 5);
  if (own) used(own, 'wrongborn.topics', 7);
  if (place) used(place, 'wrongborn.regions', 5);
  const free = [!own && 'topic', !place && 'region'].filter(Boolean);
  return 'Make one new "Where will you be born this time?" video, 1:05 to 1:15 long. First run git pull in the repository of this chat, then read film/README.md there again and follow it from start to finish. At the end put the video into the app, so that I can save it there.\n\n' +
    `Topic: ${t.name}\nRegion: ${r.name}\n` +
    (free.length ? `The ${free.join(' and the ')} ${free.length > 1 ? 'were' : 'was'} drawn at random: change ${free.length > 1 ? 'them' : 'it'} if you know a much stronger true story.\n` : '') +
    '\nTake something real that people can look up, and nothing from film/done.md or from this chat. Don\'t ask me anything before the video is done.';
}
