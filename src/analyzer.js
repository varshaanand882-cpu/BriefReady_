const vagueWords = ['modern','quickly','asap','soon','later','maybe','around','approximately','user-friendly','professional','best','simple','fast','next month','high quality'];

const patterns = [
  { re: /\b(\d+)\s+(products?|pages?|screens?|users?|sections?|items?)\b/ig, label: 'Scope' },
  { re: /\b(cart|checkout|contact form|login|sign up|dashboard|payment gateway|blog|search|booking)\b/ig, label: 'Feature' },
  { re: /\b(by [A-Z][a-z]+(?: \d{1,2})?|before [^,.!?]+|on [A-Z][a-z]+ \d{1,2})\b/g, label: 'Timeline' },
  { re: /\b(\$|₹|rs\.?\s*)\s?\d[\d,]*(?:\.\d+)?\b/ig, label: 'Budget' },
  { re: /\b(logo|photos?|images?|content|copy|text)\b/ig, label: 'Content / assets' },
  { re: /\bsee products\b/ig, label: 'Feature' },
  { re: /\bcheck prices\b/ig, label: 'Feature' },
  { re: /\bcontact us\b/ig, label: 'Feature' },
  { re: /\badmin page\b/ig, label: 'Feature' },
  { re: /\bmanage products\b/ig, label: 'Feature' }
];

function unique(arr) {
  return [...new Map(arr.map(x => [x.quote.toLowerCase(), x])).values()];
}

function localAnalyze(input) {
  const sentences = input.split(/(?<=[.!?])\s+|\n+/).map(s => s.trim()).filter(Boolean);
  const unclear = [], confirmed = [];

  for (const p of patterns) {
    p.re.lastIndex = 0;
    let m;
    while ((m = p.re.exec(input)) !== null) {
      const quote = m[0];
      const start = input.lastIndexOf('.', m.index) + 1;
      const ends = [input.indexOf('.', m.index), input.indexOf('!', m.index), input.indexOf('?', m.index)].filter(n => n >= 0);
      const end = ends.length ? Math.min(...ends) + 1 : input.length;
      const sentence = input.slice(start, end).trim();
      const isUnclear = vagueWords.some(w => new RegExp(`\\b${w.replace(/ /g,'\\s+')}\\b`, 'i').test(sentence));
      (isUnclear ? unclear : confirmed).push({
        quote: isUnclear ? sentence : quote,
        label: p.label,
        reason: isUnclear ? 'This item needs clarification.' : 'Explicitly mentioned in the client request.'
      });
    }
  }

  for (const s of sentences) {
    for (const word of vagueWords) {
      if (new RegExp(`\\b${word.replace(/ /g,'\\s+')}\\b`, 'i').test(s)) {
        unclear.push({ quote: s, label: 'Vague wording', reason: `“${word}” needs a measurable definition.` });
      }
    }
  }

  const candidates = [
    ['Target audience','Who will use the product?',['audience','customer','user']],
    ['Required pages / screens','Which pages or screens are required?',['page','screen']],
    ['Content ownership','Who provides the content and images?',['content','photo','image','logo']],
    ['Deadline','What is the exact delivery date?',['deadline','before','next month','date']],
    ['Acceptance criteria','What does “done” mean?',['approve','acceptance','done']],
    ['Technical constraints','Are there platform or hosting requirements?',['platform','integration','hosting','mobile']],
    ['Revisions','How many review rounds are expected?',['revision','review']]
  ];

  const lower = input.toLowerCase();
  const missing = candidates
    .filter(([label,q,words]) => !words.some(w => lower.includes(w)))
    .map(([label,reason]) => ({ label, quote:'Not mentioned in the request.', reason }));

  const confirmedItems = unique(confirmed).filter(x => input.includes(x.quote)).slice(0,20);
  const unclearItems = unique(unclear).slice(0,20);

  return {
    originalRequest: input,
    confirmed: confirmedItems,
    unclear: unclearItems,
    missing,
    vagueTerms: vagueWords.filter(w => lower.includes(w)),
    conflicts: [],
    deliverables: confirmedItems.filter(x => /feature|scope/i.test(x.label)).map(x => ({text:x.quote,done:false})),
    questions: missing.map((x,i) => ({priority:i<3?'High':'Medium',question:x.reason,answered:false})),
    method:'Local rule-based fallback',
    note:'Review every classification with the client. Only exact quoted details are treated as confirmed.'
  };
}

async function analyzeRequest(input) {
  const fallback = localAnalyze(input);
  const key = process.env.GEMINI_API_KEY;
  if (!key) return fallback;

  const model = process.env.GEMINI_MODEL || 'gemini-2.5-flash';
  const prompt = `Analyze this client request. Return JSON with confirmed, unclear, missing, vagueTerms, conflicts, deliverables, questions. Every confirmed and unclear quote must be an exact substring of the input. Never invent facts.\n${input}`;

  try {
    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(key)}`,
      {
        method:'POST',
        headers:{'Content-Type':'application/json'},
        body:JSON.stringify({
          contents:[{parts:[{text:prompt}]}],
          generationConfig:{responseMimeType:'application/json',temperature:0.1}
        })
      }
    );

    if (!response.ok) return fallback;
    const data = await response.json();
    const raw = data.candidates?.[0]?.content?.parts?.map(p=>p.text||'').join('') || '';
    const parsed = JSON.parse(raw);
    const exact = item => item && typeof item.quote === 'string' && (item.quote === 'Not mentioned in the request.' || input.includes(item.quote));

    parsed.confirmed = (parsed.confirmed || []).filter(exact);
    parsed.unclear = (parsed.unclear || []).filter(exact);
    parsed.missing = (parsed.missing || []).map(x=>({...x,quote:'Not mentioned in the request.'}));

    return {...fallback,...parsed,originalRequest:input,method:`AI analysis (${model})`};
  } catch {
    return fallback;
  }
}

module.exports = { localAnalyze, analyzeRequest };
