// Run after regenerating a Railway book to install the shared reader hook and refresh its catalog counts.
const fs = require('node:fs');
const path = require('node:path');
const root = path.join(__dirname, '..', 'library', 'railway-maths');
const filter = require(path.join(root, 'reader-exams.js'));
const catalogFile = path.join(root, 'catalog.json');
const catalog = JSON.parse(fs.readFileSync(catalogFile));
const script = '<script src="reader-exams.js"></script>';
const hook = 'draw=RailwayExamFilter.science({pages:PAGES,questionPages:QPAGE,questionsAt:QP,solutionsAt:SP,meta:GIDMETA,lists:EXAM_LIST,labels:FLT_LABEL,chapters:CHLIST,state:S,strip,contents:CH_PAGE,draw});';
function readJSON(source, start, end) {
  const offset = source.indexOf(start);
  if (offset < 0) throw new Error('Missing reader data: ' + start);
  const finish = source.indexOf(end, offset + start.length);
  if (finish < 0) throw new Error('Missing reader data terminator: ' + start);
  return JSON.parse(source.slice(offset + start.length, finish));
}
for (const book of catalog.filter(entry => !entry.school)) {
  const file = path.join(root, book.file);
  let html = fs.readFileSync(file, 'utf8');
  if (book.file.startsWith('rrb-science-')) {
    const pages = readJSON(html, 'var PAGES=', ';\nvar QP=');
    const questionPages = JSON.parse(html.match(/QPAGE=(\{[^}]*\})/)[1]);
    const examLists = readJSON(html, 'var EXAM_LIST=', ';\n');
    const counts = { matric: 0, intermediate: 0, higher: 0 };
    for (const key of Object.values(filter.questionLevels(pages, questionPages))) if (key) counts[key]++;
    const chips = ['GROUPD', 'NTPC', 'JE', 'ALP', 'RPF'];
    book.examCounts = { ...counts, ...Object.fromEntries(chips.map(chip => [chip, examLists[chip].length])) };
    if (!html.includes(hook)) {
      const end = '\ndraw();\n})();</script>';
      if (!html.includes(end)) throw new Error('Missing science hook location: ' + book.file);
      html = html.replace('</head>', script + '\n</head>').replace(end, '\n' + hook + end);
    }
  } else if (!html.includes(script)) {
    const install = `<script>RailwayExamFilter.maths(${JSON.stringify(book.target)});</script>`;
    html = html.replace('</body>', script + '\n' + install + '\n</body>');
  }
  if (!html.includes(script)) throw new Error('Missing shared script: ' + book.file);
  if (html !== fs.readFileSync(file, 'utf8')) fs.writeFileSync(file, html);
}
const formatted = JSON.stringify(catalog, null, 2).replace(/"classes": \[\n\s+(\d+)\n\s+\]/g, '"classes": [$1]');
fs.writeFileSync(catalogFile, formatted + '\n');
