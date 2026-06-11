export function clamp(v) {
  return Math.min(Math.max(v, 0), 100);
}

export function getBadgeColor(score, type) {
  if (type === 'redness') {
    if (score < 30) return 'bg-green-50 text-green-700 border-green-200';

    if (score <= 60) return 'bg-yellow-50 text-yellow-700 border-yellow-200';

    return 'bg-red-50 text-red-700 border-red-200';
  }
  if (type === 'oiliness') {
    if (score < 30) return 'bg-sky-50 text-sky-700 border-sky-200';

    if (score <= 60) return 'bg-blue-50 text-blue-700 border-blue-200';

    return 'bg-violet-50 text-violet-700 border-violet-200';
  }

  if (score < 30) return 'bg-slate-50 text-slate-500 border-slate-200';

  if (score <= 60) return 'bg-slate-100 text-slate-600 border-slate-300';

  return 'bg-slate-200 text-slate-700 border-slate-400';
}

export function getBarColor(score, type) {
  if (type === 'redness') {
    if (score < 30) return 'bg-green-500';

    if (score <= 60) return 'bg-yellow-400';

    return 'bg-red-500';
  }
  if (type === 'oiliness') {
    if (score < 30) return 'bg-sky-300';

    if (score <= 60) return 'bg-blue-500';

    return 'bg-violet-700';
  }

  if (score < 30) return 'bg-slate-300';

  if (score <= 60) return 'bg-slate-500';

  return 'bg-slate-700';
}

export function escHtml(str) {
  return str.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

export function inlineMarkdown(text) {
  return escHtml(text).replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>').replace(/\*(.+?)\*/g, '<em>$1</em>');
}

export function simpleMarkdown(text) {
  const lines = text.split('\n');
  const html = [];
  let inList = false;

  for (const line of lines) {
    if (/^### (.+)/.test(line)) {
      if (inList) { html.push('</ul>'); inList = false; }

      html.push(`<h3 class="font-semibold text-slate-800 text-sm mt-4 mb-1 first:mt-0">${escHtml(line.replace(/^### /, ''))}</h3>`);
      continue;
    }

    if (/^## (.+)/.test(line)) {
      if (inList) { html.push('</ul>'); inList = false; }

      html.push(`<h2 class="font-bold text-slate-900 text-sm mt-4 mb-1 first:mt-0">${escHtml(line.replace(/^## /, ''))}</h2>`);
      continue;
    }

    if (/^[-*] (.+)/.test(line)) {
      if (!inList) { html.push('<ul class="list-disc list-inside space-y-0.5 pl-1">'); inList = true; }

      html.push(`<li class="text-slate-600">${inlineMarkdown(line.replace(/^[-*] /, ''))}</li>`);
      continue;
    }

    if (inList) { html.push('</ul>'); inList = false; }

    if (line.trim() === '') { html.push('<div class="h-2"></div>'); continue; }

    html.push(`<p>${inlineMarkdown(line)}</p>`);
  }

  if (inList) html.push('</ul>');
  
  return html.join('\n');
}
