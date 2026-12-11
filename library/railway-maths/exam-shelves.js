const RailwayMaths = (() => {
  const root = 'library/railway-maths/';
  const ntpc = 'rrb-ntpc';
  const graduate = 'rrb-ntpc-graduate';
  const undergraduate = 'rrb-ntpc-undergraduate';
  const graduateQualification = qual => ['graduation', 'postgrad'].includes(qual?.cat);
  const class12Qualification = qual => /^class-(?:12-pass|11-12-)/.test(qual?.slug || '');
  const class10Qualification = qual => ['class-10', 'class-10-pass'].includes(qual?.slug);
  const auditedQualification = qual => class12Qualification(qual) ||
    class10Qualification(qual) || ['iti', 'diploma'].includes(qual?.cat);
  const class12Targets = new Set(['ssc-chsl', 'ssc-steno', undergraduate]);
  const technicianQualifications = new Set(['iti-mechanical', 'iti-electrical']);
  const alpQualifications = new Set([...technicianQualifications, 'diploma-mechanical', 'diploma-electrical',
    'diploma-electronics', 'diploma-automobile']);
  const postNames = {
    'agniveer-army': ['थल सेना अग्निवीर (जनरल ड्यूटी)', 'Army Agniveer (General Duty)'],
    'ib-acio': ['आईबी सुरक्षा सहायक', 'IB Security Assistant/Executive'],
    'esic-epfo': ['ईएसआईसी एमटीएस', 'ESIC MTS'],
    'capf-head-constable': ['सीएपीएफ़ कांस्टेबल (ट्रेड्समैन)', 'CAPF Constable (Tradesman)'],
    'coast-guard': ['भारतीय तटरक्षक नाविक (घरेलू शाखा)', 'Indian Coast Guard Navik (Domestic Branch)'],
    'rrb-technician': ['आरआरबी टेक्नीशियन ग्रेड 3', 'RRB Technician Grade III'],
  };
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
      if (graduateQualification(qual) && !existing.has(section)) expanded.push({ target: section, status: 'passed' });
      if ((graduateQualification(qual) || ['iti', 'diploma'].includes(qual.cat) ||
           goals.some(goal => goal.target === ntpc)) && !existing.has(ministerial)) {
        expanded.push({ target: ministerial, status: 'any' });
      }
      qual.exams = auditedQualification(qual) ? expanded.flatMap(goal => eligibleGoal(goal, qual)) : expanded;
    }
    families = config.families;
    return config;
  }

  function eligibleGoal(goal, qual) {
    const id = goal.target;
    if (class12Targets.has(id) && class10Qualification(qual)) return [];
    if (id === 'rrb-alp' && !alpQualifications.has(qual.slug)) return [];
    if (id === 'rrb-technician' && !technicianQualifications.has(qual.slug)) return [];
    if ([graduate, 'rrb-section-controller'].includes(id)) return [];
    const names = postNames[id];
    return [names ? { ...goal, hi: names[0], en: names[1] } : goal];
  }

  function eligibleTargets(qual, status, state) {
    // CSBC Advt. 01/2025 §4(iii) requires 10+2 or a recognized equivalent for Bihar constables.
    const biharMatricOnly = state === 'BR' && class10Qualification(qual);
    return (qual?.exams || []).filter(goal => (goal.status === 'any' || status === 'passed') &&
      !(biharMatricOnly && goal.target === 'police-constable'));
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

  function examFor(subject, setup, legacyExam, examFilter) {
    const tags = (subject?.forTags || []).filter(tag => !examFilter || tag.en === examFilter);
    const selected = tags.map(tag => tag.target).filter(Boolean);
    const fallback = examFilter ? [] : (setup?.exams || []);
    const legacy = (legacyExam || '').startsWith('exam:') ? [legacyExam.slice(5)] : [];
    return [...selected, ...fallback, ...legacy].find(RailwayExamFilter.level);
  }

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
    const preferred = examFor(subject, setup, legacyExam, examFilter);
    if (setup?.qual) {
      const targets = [...new Set((subject.forTags || [])
        .filter(tag => !examFilter || tag.en === examFilter).map(tag => tag.target))];
      const levels = targets.map(t => families[t]?.level).filter(level => level && !isSchool(level));
      return shelf.map(book => {
        const own = bookTargets(book).find(t => targets.includes(t));
        const recognized = targets.map(RailwayExamFilter.level).filter(Boolean);
        const sameLevel = bookTargets(book).find(t => recognized.includes(RailwayExamFilter.level(t)));
        const same = recognized.length ? !!sameLevel : bookLevels(book).some(level => levels.includes(level));
        const exam = book.examCounts ? preferred : (own || sameLevel);
        return own || same ? { ...book, own: !!own, exam } : null;
      }).filter(Boolean).sort((a, b) => b.own - a.own);
    }
    const legacyTarget = (legacyExam || '').startsWith('exam:') ? legacyExam.slice(5) : '';
    return shelf.filter(book => bookTargets(book).some(t => t === legacyTarget ||
      (legacyTarget === ntpc && [graduate, undergraduate].includes(t)))).map(book => ({ ...book, own: true, exam: preferred }));
  }

  return { root, load, configure, target, eligibleTargets, auditedQualification, examFor, books, catalog: () => catalog.slice() };
})();
