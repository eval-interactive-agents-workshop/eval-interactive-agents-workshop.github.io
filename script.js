const menuButton = document.querySelector('.menu-button');
const siteNav = document.querySelector('.site-nav');

menuButton?.addEventListener('click', () => {
  const isOpen = menuButton.getAttribute('aria-expanded') === 'true';
  menuButton.setAttribute('aria-expanded', String(!isOpen));
  menuButton.textContent = isOpen ? 'Menu' : 'Close';
  siteNav?.classList.toggle('is-open', !isOpen);
});

siteNav?.addEventListener('click', (event) => {
  if (!(event.target instanceof HTMLAnchorElement)) return;

  menuButton?.setAttribute('aria-expanded', 'false');
  if (menuButton) menuButton.textContent = 'Menu';
  siteNav.classList.remove('is-open');
});

// Accepted papers: filter box and deep links into the collapsed sessions.
const paperFilter = document.querySelector('.paper-filter');
const paperFilterInput = paperFilter?.querySelector('input');
const paperFilterStatus = paperFilter?.querySelector('.paper-filter-status');

// Lowercase, strip accents, and unify dashes and apostrophes so typed queries match titles and names.
const searchText = (text) => text
  .normalize('NFD')
  .replace(/[\u0300-\u036f]/g, '')
  .replace(/[\u2010-\u2015]/g, '-')
  .replace(/[\u2018\u2019]/g, "'")
  .toLowerCase()
  .replace(/\s+/g, ' ')
  .trim();

// Author lists longer than eight names end in "et al."; the full list is in the title attribute.
const readPaper = (item) => {
  const title = searchText(item.querySelector('a')?.textContent ?? '');
  const authors = item.querySelector('.paper-authors');
  const shownAuthors = authors?.textContent ?? '';
  const allAuthors = authors?.title || shownAuthors;
  const names = (list) => list.split(', ').filter((name) => name !== 'et al.').map(searchText);

  return {
    item,
    authors,
    shownAuthors,
    allAuthors,
    shownFields: [title, ...names(shownAuthors)],
    allFields: [title, ...names(allAuthors)],
  };
};

// Every typed word has to appear in the title, or in one author's name, so that
// "zhou yu" finds the author Zhou Yu rather than any paper with a Zhou and a Yu.
const matchesFilter = (fields, terms) => fields.some((field) => terms.every((term) => field.includes(term)));

const paperGroups = [...document.querySelectorAll('.paper-group')].map((group) => {
  const count = group.querySelector('.paper-group-count');

  return {
    group,
    count,
    countText: count.textContent,
    papers: [...group.querySelectorAll('.paper-list > li')].map(readPaper),
    wasOpen: false,
  };
});

let isFiltering = false;

const filterPapers = () => {
  const terms = searchText(paperFilterInput.value).split(' ').filter(Boolean);
  const filtering = terms.length > 0;
  let shown = 0;
  let total = 0;

  paperGroups.forEach((entry) => {
    if (filtering && !isFiltering) entry.wasOpen = entry.group.open;

    let matches = 0;
    entry.papers.forEach((paper) => {
      const isMatch = matchesFilter(paper.allFields, terms);
      // Spell out the full author list when the match is a name hidden behind "et al.".
      const showAll = isMatch && !matchesFilter(paper.shownFields, terms);

      paper.item.hidden = !isMatch;
      if (paper.authors) paper.authors.textContent = showAll ? paper.allAuthors : paper.shownAuthors;
      if (isMatch) matches += 1;
    });

    shown += matches;
    total += entry.papers.length;
    entry.group.hidden = matches === 0;
    entry.count.textContent = filtering ? `${matches} of ${entry.papers.length}` : entry.countText;
    if (filtering) entry.group.open = matches > 0;
    else if (isFiltering) entry.group.open = entry.wasOpen;
  });

  isFiltering = filtering;
  if (!filtering) paperFilterStatus.textContent = '';
  else if (shown === 0) paperFilterStatus.textContent = 'No papers match.';
  else paperFilterStatus.textContent = `Showing ${shown} of ${total} papers`;
};

if (paperFilter && paperFilterInput && paperFilterStatus) {
  paperFilter.hidden = false;
  paperFilterInput.addEventListener('input', filterPapers);
  filterPapers();
}

const openPaperGroup = (hash) => {
  const target = hash.length > 1 ? document.getElementById(decodeURIComponent(hash.slice(1))) : null;
  if (!(target instanceof HTMLDetailsElement)) return;

  if (target.hidden && paperFilterInput) {
    paperFilterInput.value = '';
    filterPapers();
  }
  target.open = true;
};

document.querySelectorAll('a[href^="#"]').forEach((link) => {
  link.addEventListener('click', () => openPaperGroup(link.hash));
});

openPaperGroup(window.location.hash);
