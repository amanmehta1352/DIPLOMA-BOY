-- 0177: Indian exam families still missing from the setup (audit 2026-12-10). Additive only: new setup_only exams,
-- eligibility rows, and general science for RPF (its General Awareness paper asks science).
-- Backup of qualification_exams before this: mtb.bk_0177_qualification_exams.
create table if not exists mtb.bk_0177_qualification_exams as select * from mtb.qualification_exams;
create table if not exists mtb.bk_0177_exams_rpf as select * from mtb.exams where slug in ('rpf-si','rpf-constable');

create temporary table _fam (slug text, hi text, en text, lvl text, cat text, subj text[]) on commit drop;
insert into _fam values
 -- SSC / central government
 ('ssc-jht','एसएससी जूनियर हिंदी ट्रांसलेटर (JHT)','SSC Junior Hindi Translator (JHT)','govt_basic','ssc','{hindi,english}'),
 ('ib-acio','आईबी एसीआईओ / सिक्योरिटी असिस्टेंट','IB ACIO / Security Assistant','govt_basic','ssc','{general-awareness,maths,reasoning,english}'),
 ('fci','एफसीआई (भारतीय खाद्य निगम) भर्ती','FCI (Food Corporation of India) recruitment','govt_basic','ssc','{maths,reasoning,english,general-awareness,computer-basics}'),
 ('esic-epfo','ईएसआईसी / ईपीएफओ (UDC, SSA, MTS)','ESIC / EPFO (UDC, SSA, MTS)','govt_basic','ssc','{maths,reasoning,english,general-awareness,computer-basics}'),
 ('court-clerk','कोर्ट भर्ती (हाई कोर्ट / सुप्रीम कोर्ट क्लर्क, स्टेनो)','Court recruitment (High Court / Supreme Court clerk, steno)','govt_basic','ssc','{english,hindi,general-awareness,maths,reasoning,computer-basics}'),
 ('state-patwari','पटवारी / लेखपाल / ग्राम सेवक / VDO','Patwari / Lekhpal / Gram Sevak / VDO','govt_basic','ssc','{general-awareness,general-science,hindi,maths,reasoning,computer-basics}'),
 -- banking & insurance
 ('ibps-so','आईबीपीएस एसओ (स्पेशलिस्ट ऑफ़िसर)','IBPS SO (Specialist Officer)','banking','banking','{maths,reasoning,english,general-awareness}'),
 ('nabard','नाबार्ड (ग्रेड A / विकास सहायक)','NABARD (Grade A / Development Assistant)','banking','banking','{maths,reasoning,english,general-awareness,computer-basics}'),
 ('sebi-grade-a','सेबी ग्रेड A','SEBI Grade A','banking','banking','{maths,reasoning,english,general-awareness}'),
 ('lic-assistant','एलआईसी असिस्टेंट / एडीओ','LIC Assistant / ADO','banking','banking','{maths,reasoning,english,general-awareness,computer-basics}'),
 ('insurance-ao','बीमा अधिकारी / असिस्टेंट (NIACL, UIIC, GIC)','Insurance officer / assistant (NIACL, UIIC, GIC)','banking','banking','{maths,reasoning,english,general-awareness,computer-basics}'),
 -- defence
 ('coast-guard','भारतीय तटरक्षक (नाविक / यांत्रिक)','Indian Coast Guard (Navik / Yantrik)','govt_defence','defence','{maths,general-science:physics,english,reasoning,general-awareness}'),
 ('territorial-army','टेरिटोरियल आर्मी (अधिकारी)','Territorial Army (Officer)','govt_defence','defence','{maths,reasoning,english,general-awareness}'),
 ('capf-head-constable','सीएपीएफ़ हेड कांस्टेबल / ट्रेड्समैन (BSF, CRPF, CISF, ITBP)','CAPF Head Constable / Tradesman (BSF, CRPF, CISF, ITBP)','govt_basic','defence','{maths,reasoning,general-awareness,general-science,english,hindi}'),
 ('military-nursing','मिलिट्री नर्सिंग सर्विस (B.Sc नर्सिंग)','Military Nursing Service (B.Sc Nursing)','medical','defence','{general-science:physics+chemistry+biology,english,general-awareness}'),
 -- police & state uniformed
 ('state-uniformed','वन रक्षक / जेल वार्डर / उत्पाद सिपाही / फ़ायरमैन','Forest Guard / Jail Warder / Excise Constable / Fireman','govt_basic','police','{general-awareness,general-science,maths,reasoning,hindi}'),
 -- civil services
 ('upsc-epfo','यूपीएससी ईपीएफओ (EO/AO, APFC)','UPSC EPFO (EO/AO, APFC)','upsc_civil','civil-services','{general-awareness,english,maths,reasoning}'),
 ('upsc-cms','यूपीएससी सीएमएस (संयुक्त चिकित्सा सेवा)','UPSC CMS (Combined Medical Services)','medical','civil-services','{medicine}'),
 -- technical
 ('aai-je','एएआई जेई (एयर ट्रैफ़िक कंट्रोल / तकनीकी)','AAI JE (Air Traffic Control / Technical)','govt_technical','tech-psu','{general-science:physics,maths,english,general-awareness,branch-engineering}'),
 -- teaching
 ('state-set','राज्य पात्रता परीक्षा (SET / SLET)','State Eligibility Test (SET / SLET)','advanced_research','research','{teaching-aptitude,reasoning}'),
 ('deled-entrance','डी.एल.एड. प्रवेश परीक्षा','D.El.Ed. entrance','govt_basic','entrance','{general-awareness,general-science,hindi,english,maths,reasoning}'),
 ('bed-entrance','बी.एड. प्रवेश परीक्षा','B.Ed. entrance','govt_basic','entrance','{general-awareness,reasoning,english,hindi,teaching-aptitude}'),
 -- entrance
 ('jnvst','नवोदय विद्यालय प्रवेश (JNVST)','Navodaya Vidyalaya entrance (JNVST)','class_6_8','school-comp','{reasoning,maths,hindi,english,general-science}'),
 ('nmms','एनएमएमएस छात्रवृत्ति परीक्षा','NMMS scholarship exam','class_6_8','school-comp','{reasoning,maths,general-science,general-awareness}'),
 ('iti-entrance','आईटीआई प्रवेश परीक्षा','ITI admission test','class_9_10','entrance','{maths,general-science,reasoning,general-awareness}'),
 ('bitsat','बिटसैट','BITSAT','engineering','entrance','{general-science:physics+chemistry,maths,english,reasoning}'),
 ('nchm-jee','एनसीएचएम जेईई (होटल मैनेजमेंट)','NCHM JEE (Hotel Management)','class_11_12_sci','entrance','{maths,reasoning,english,general-awareness}'),
 ('nift-nid','डिज़ाइन प्रवेश (NIFT, NID, UCEED)','Design entrance (NIFT, NID, UCEED)','class_11_12_sci','entrance','{maths,english,general-awareness,reasoning}'),
 ('anm-gnm-entrance','एएनएम / जीएनएम प्रवेश','ANM / GNM entrance','medical','entrance','{general-science:physics+chemistry+biology,english,general-awareness}'),
 ('paramedical-entrance','पैरामेडिकल प्रवेश (BMLT, DMLT, AIIMS पैरामेडिकल)','Paramedical entrance (BMLT, DMLT, AIIMS paramedical)','medical','entrance','{general-science:physics+chemistry+biology,english,general-awareness}'),
 ('cuet-pg','सीयूईटी पीजी','CUET PG','advanced_research','entrance','{general-awareness,reasoning,english}'),
 ('iit-jam','आईआईटी जैम (M.Sc प्रवेश)','IIT JAM (M.Sc entrance)','advanced_research','research','{general-science,maths}'),
 -- health
 ('fmge','एफएमजीई (विदेश से MBBS)','FMGE (foreign MBBS)','medical','health','{medicine}'),
 ('cho','सामुदायिक स्वास्थ्य अधिकारी (CHO)','Community Health Officer (CHO)','medical','health','{nursing,general-awareness}'),
 ('lab-technician','लैब टेक्नीशियन / पैरामेडिकल स्टाफ़ भर्ती','Lab Technician / Paramedical staff recruitment','medical','health','{general-science,general-awareness,reasoning}'),
 -- law & management
 ('mba-entrance','एमबीए प्रवेश (MAT, XAT, CMAT, SNAP)','MBA entrance (MAT, XAT, CMAT, SNAP)','law_management','law-mgmt','{quant-law,reasoning,english-law,general-awareness}'),
 ('ipmat','आईपीएमएटी (IIM 5-वर्षीय)','IPMAT (IIM 5-year)','law_management','law-mgmt','{quant-law,english-law,reasoning}'),
 ('ca-cs-cma','सीए / सीएस / सीएमए फ़ाउंडेशन','CA / CS / CMA Foundation','graduation_com','law-mgmt','{accountancy,business-law,maths-com,economics-com}'),
 ('clat-pg','क्लैट पीजी (LLM)','CLAT PG (LLM)','law_management','law-mgmt','{law}');

insert into mtb.exams (slug, name_en, name_hi, active, setup_only, family_slug, family_hi, family_en, content_level, exam_cat, stage_sort, setup_subjects)
select f.slug, f.en, f.hi, false, true, f.slug, f.hi, f.en, f.lvl, f.cat, 1, f.subj from _fam f
on conflict (slug) do nothing;

-- RPF CBT "General Awareness" includes general science
update mtb.exams set setup_subjects = array_append(setup_subjects, 'general-science')
 where slug in ('rpf-si','rpf-constable') and not ('general-science' = any(setup_subjects));

create temporary table _el (q text, t text, st text, why text) on commit drop;
-- school students (studying): school competitions and entrances
insert into _el values
 ('class-6','olympiad','any','olympiads are open to school students'),
 ('class-7','olympiad','any','olympiads are open to school students'),
 ('class-8','jnvst','any','JNVST class IX lateral entry: studying class 8'),
 ('class-7','nmms','any','NMMS is written in class 8'),
 ('class-8','nmms','any','NMMS: studying class 8'),
 ('class-10','iti-entrance','any','ITI admission: 10th appearing / passed'),
 ('class-11-12-pcm','bitsat','any','BITSAT: 12th PCM appearing / passed'),
 ('class-11-12-pcb','anm-gnm-entrance','any','GNM: 12th (science preferred)'),
 ('class-11-12-pcb','paramedical-entrance','any','paramedical courses: 12th PCB'),
 ('class-11-12-pcb','military-nursing','any','MNS: 12th PCB with English');
insert into _el select a.q, b.t, 'any', b.why from (values ('class-11-12-pcm'),('class-11-12-pcb'),('class-11-12-commerce'),('class-11-12-arts')) a(q)
 cross join (values ('nchm-jee','12th appearing / passed'),('nift-nid','12th appearing / passed'),('ipmat','12th appearing / passed'),
  ('ca-cs-cma','foundation after 12th'),('deled-entrance','12th appearing / passed')) b(t, why);
insert into _el select a.q, 'anm-gnm-entrance', 'any', 'ANM / GNM: 12th pass' from (values ('class-11-12-arts'),('class-11-12-commerce')) a(q);
-- 10th-pass level jobs and entrances
insert into _el select a.q, b.t, 'any', b.why from (values ('class-10-pass'),('class-12-pass'),('iti-mechanical'),('iti-electrical'),('iti-copa'),
  ('diploma-mechanical'),('diploma-civil'),('diploma-electrical'),('diploma-electronics'),('diploma-computer'),('diploma-automobile'),
  ('diploma-pharmacy'),('diploma-nursing'),('diploma-deled')) a(q)
 cross join (values ('state-uniformed','10th / 12th pass posts'),('capf-head-constable','tradesman: 10th; head constable: 12th'),
  ('coast-guard','Yantrik: 10th + diploma; Navik: 10th / 12th'),('fci','Category IV: 10th pass'),('esic-epfo','MTS: 10th pass'),
  ('ib-acio','Security Assistant: 10th pass')) b(t, why);
insert into _el select a.q, 'iti-entrance', 'any', 'ITI admission: 10th pass' from (values ('class-10-pass'),('class-12-pass')) a(q);
-- 12th-pass level
insert into _el select a.q, b.t, 'any', b.why from (values ('class-12-pass'),('diploma-mechanical'),('diploma-civil'),('diploma-electrical'),
  ('diploma-electronics'),('diploma-computer'),('diploma-automobile'),('diploma-pharmacy'),('diploma-nursing'),('diploma-deled')) a(q)
 cross join (values ('court-clerk','12th / graduate posts'),('state-patwari','12th / graduate posts'),('deled-entrance','12th pass'),
  ('lic-assistant','graduate posts; some states 12th'),('nchm-jee','12th pass')) b(t, why);
insert into _el select a.q, b.t, 'passed', b.why from (values ('class-11-12-pcm'),('class-11-12-pcb'),('class-11-12-commerce'),('class-11-12-arts')) a(q)
 cross join (values ('court-clerk','12th-level posts'),('state-patwari','12th-level posts'),('state-uniformed','12th pass'),
  ('capf-head-constable','head constable: 12th pass'),('coast-guard','Navik GD: 12th with maths + physics')) b(t, why);
insert into _el values ('class-12-pass','anm-gnm-entrance','any','ANM / GNM: 12th pass'),('class-12-pass','paramedical-entrance','any','12th (science) pass');
-- diplomas
insert into _el select a.q, 'aai-je', 'any', 'AAI JE (technical): diploma / degree in the branch' from (values ('diploma-electrical'),('diploma-electronics'),('diploma-civil'),('diploma-mechanical')) a(q);
-- every graduate / postgraduate
insert into _el select q.slug, b.t, 'any', b.why from mtb.qualifications q cross join (values
 ('ib-acio','ACIO: any graduate'),('fci','Category III: graduate'),('esic-epfo','UDC / SSA: graduate'),('court-clerk','graduate posts'),
 ('state-patwari','graduate posts'),('ibps-so','graduate in the specialist field'),('nabard','graduate with required marks'),
 ('sebi-grade-a','graduate / postgraduate'),('lic-assistant','any graduate'),('insurance-ao','any graduate'),
 ('territorial-army','any graduate (civil job holder)'),('upsc-epfo','any graduate'),('state-uniformed','graduate posts also open'),
 ('capf-head-constable','12th pass'),('mba-entrance','any graduate'),('bed-entrance','graduate'),('cuet-pg','graduate (final year allowed)'),
 ('ssc-jht','graduate with Hindi + English')) b(t, why)
 where q.cat in ('graduation','postgrad');
insert into _el select a.q, 'aai-je', 'any', 'AAI JE ATC: B.Sc PCM / B.Tech' from (values ('bsc'),('btech-mechanical'),('btech-civil'),('btech-electrical'),('btech-electronics'),('btech-computer')) a(q);
insert into _el values
 ('bsc','iit-jam','any','JAM: B.Sc final year / passed'),
 ('postgrad','state-set','any','master''s degree'),('mba','state-set','any','master''s degree'),('mca','state-set','any','master''s degree'),
 ('mbbs','upsc-cms','any','MBBS with internship'),('mbbs','fmge','any','foreign MBBS graduates'),
 ('bsc-nursing','cho','any','B.Sc Nursing + CCH'),('diploma-nursing','cho','any','GNM + CCH (some states)'),
 ('bsc','lab-technician','any','B.Sc / DMLT'),('diploma-pharmacy','lab-technician','any','paramedical posts'),
 ('llb','clat-pg','any','LL.B. final year / passed'),('bcom','ca-cs-cma','any','direct entry after graduation');

insert into mtb.qualification_exams (qual_slug, target, status, why, sort)
select q, t, min(st), min(why), 300 + (row_number() over (partition by q order by t))::int from _el
where exists (select 1 from mtb.qualifications where slug = q) and exists (select 1 from mtb.exams where slug = t)
group by q, t
on conflict (qual_slug, target) do nothing;
