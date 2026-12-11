const RailwayMaths = (() => {
  const root = 'library/railway-maths/';
  const ntpc = 'rrb-ntpc';
  const graduate = 'rrb-ntpc-graduate';
  const undergraduate = 'rrb-ntpc-undergraduate';
  const graduateQualification = qual => ['graduation', 'postgrad'].includes(qual?.cat);
  let catalog = [];
  let loading;
  let families = {};

  function load() {
    return loading || (loading = fetch(root + 'catalog.json')
      .then(response => {
        if (!response.ok) throw new Error('Railway Maths catalog unavailable');
        return response.json();
      })
      .then(books => { catalog = books; })
      .catch(() => { loading = null; }));
  }

  function configure(config) {
    const ntpcFamily = config.families[ntpc];
    if (ntpcFamily) {
      config.families[graduate] ||= { ...ntpcFamily, hi: 'आरआरबी एनटीपीसी ग्रेजुएट', en: 'RRB NTPC Graduate' };
      config.families[undergraduate] ||= { ...ntpcFamily, hi: 'आरआरबी एनटीपीसी अंडरग्रेजुएट', en: 'RRB NTPC Undergraduate' };
    }

    const section = 'rrb-section-controller';
    const ministerial = 'rrb-ministerial-isolated';
    const preparation = (hi, en) => ({ hi, en, cat: 'railway', level: 'govt_basic', subjects: ['maths'] });
    config.families[section] ||= preparation('आरआरबी सेक्शन कंट्रोलर', 'RRB Section Controller');
    config.families[ministerial] ||= preparation('आरआरबी मिनिस्टीरियल व आइसोलेटेड', 'RRB Ministerial & Isolated');

    for (const qual of config.quals) {
      const goals = qual.exams || [];
      const existing = new Set(goals.map(goal => goal.target));
      const expanded = goals.flatMap(goal => {
        if (goal.target !== ntpc || !ntpcFamily) return [goal];
        const variants = graduateQualification(qual) ? [graduate, undergraduate] : [undergraduate];
        return variants.filter(target => !existing.has(target))
          .map(target => ({ ...goal, target, hi: config.families[target].hi, en: config.families[target].en }));
      });
      if (graduateQualification(qual) && !existing.has(section)) expanded.push({ target: section, status: 'any' });
      if ((graduateQualification(qual) || ['diploma', 'iti'].includes(qual.cat) ||
           goals.some(goal => goal.target === ntpc)) && !existing.has(ministerial)) {
        expanded.push({ target: ministerial, status: 'any' });
      }
      qual.exams = expanded;
    }
    families = config.families;
    return config;
  }

  function target(id, qual) {
    return id === ntpc ? (graduateQualification(qual) ? graduate : undergraduate) : id;
  }

  // A book is for one exam (target) or several (targets); subject defaults to maths.
  const bookTargets = book => book.targets || [book.target];
  // One copy of a book serves every exam at its own level. Its level is the content level of the exams it
  // was made for (or book.levels). It is never shown at a school level: exam questions do not go down to a class.
  const isSchool = level => String(level || '').startsWith('class_');
  const bookLevels = book => book.levels ||
    [...new Set(bookTargets(book).map(t => families[t]?.level).filter(Boolean))];

  // Returns the books for a subject shelf; own = made for one of the student's exams, otherwise
  // shown for practice because it is at the same level as one of them.
  function books(subject, setup, legacyExam, examFilter) {
    const slug = subject?.subject?.slug;
    // A shared school level does not identify the student’s class.
    if (isSchool(subject?.level)) {
      const chosenClass = { 'class-9': 9, 'class-10': 10 }[setup?.qual];
      return catalog.filter(book => book.school && book.classes?.includes(chosenClass) &&
        (book.levels || []).includes(subject.level) &&
        (book.subjects || [book.subject]).includes(slug)).map(book => ({ ...book, own: true }));
    }
    const shelf = catalog.filter(book => !book.school && (book.subject || 'maths') === slug);
    if (!shelf.length) return [];
    if (setup?.qual) {
      const targets = [...new Set((subject.forTags || [])
        .filter(tag => !examFilter || tag.en === examFilter).map(tag => tag.target))];
      const levels = targets.map(t => families[t]?.level).filter(level => level && !isSchool(level));
      return shelf.map(book => {
        const own = bookTargets(book).some(t => targets.includes(t));
        const same = !own && bookLevels(book).some(level => levels.includes(level));
        return own || same ? { ...book, own } : null;
      }).filter(Boolean).sort((a, b) => b.own - a.own);
    }
    const legacyTarget = (legacyExam || '').startsWith('exam:') ? legacyExam.slice(5) : '';
    return shelf.filter(book => bookTargets(book).some(t => t === legacyTarget ||
      (legacyTarget === ntpc && [graduate, undergraduate].includes(t)))).map(book => ({ ...book, own: true }));
  }

  return { root, load, configure, target, books, catalog: () => catalog.slice() };
})();
