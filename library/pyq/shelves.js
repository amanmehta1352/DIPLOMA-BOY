/* PYQ books stored in the database (mtb.pyq_*), shown as shelves inside the
   app library. Only chapters whose questions are published AND copyright-
   cleared are listed (the database itself refuses everything else). The book
   opens in the app's own reader layer with the locked Foundation design. */
const PyqBooks = (() => {
  const SB = 'https://wobmtlcpszcntczkebtt.supabase.co/rest/v1/';
  const KEY = 'sb_publishable_7ZZEUDULfYaMHSeLIxfluQ_fZWSCi8R';
  const reader = 'library/pyq/reader.html';
  // which exams and subjects each book serves
  const SERVES = {
    'rrb-science': { subjects: ['general-science'], targets: t => /^(rrb-|rpf-)/.test(t) },
    'ssc-maths':   { subjects: ['maths'], targets: t => /^ssc-/.test(t) && t !== 'ssc-je' },
  };
  let chapters = [], books = {}, loading;
  const get = p => fetch(SB + p, { headers: { apikey: KEY, Authorization: 'Bearer ' + KEY, 'Accept-Profile': 'mtb' } })
    .then(r => { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); });

  function load() {
    return loading || (loading = Promise.all([
      get('pyq_books?select=book_key,title_hi,title_en,sort&order=sort'),
      get('pyq_chapter_counts?select=book_key,ch_key,sort,title_hi,title_en,q_visible&q_visible=gt.0&order=sort'),
    ]).then(([b, c]) => { books = Object.fromEntries(b.map(x => [x.book_key, x])); chapters = c; })
      .catch(() => { loading = null; }));
  }

  function list(subject, setup, legacyExam) {
    const slug = subject?.subject?.slug;
    const targets = setup?.qual ? (subject.forTags || []).map(t => t.target)
      : [(legacyExam || '').startsWith('exam:') ? legacyExam.slice(5) : ''];
    return chapters.filter(c => {
      const s = SERVES[c.book_key];
      return s && books[c.book_key] && s.subjects.includes(slug) && targets.some(t => t && s.targets(t));
    }).map(c => ({ ...c, book: books[c.book_key] }));
  }

  const href = c => reader + '?' + new URLSearchParams({ book: c.book_key, ch: c.ch_key });
  return { load, list, href };
})();
