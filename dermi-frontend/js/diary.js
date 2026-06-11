import { ApiClient, ApiError, NetworkError } from './api.js';
import { ENDPOINTS } from './config.js';
import { UIStateManager, cloneTemplate } from './ui.js';
import { getBadgeColor, simpleMarkdown, escHtml } from './utils.js';

const tabBtnAnalysis = document.getElementById('tab-btn-analysis');
const tabBtnDiary    = document.getElementById('tab-btn-diary');
const tabAnalysis    = document.getElementById('tab-analysis');
const tabDiary       = document.getElementById('tab-diary');

const diaryLoading = document.getElementById('diary-loading');
const diaryEmpty   = document.getElementById('diary-empty');
const diaryError   = document.getElementById('diary-error');
const diaryList    = document.getElementById('diary-list');

const diaryState = new UIStateManager({
  loading: { el: diaryLoading, display: 'flex' },
  empty:   { el: diaryEmpty,   display: 'flex' },
  error:   { el: diaryError },
  content: { el: diaryList },
});

let onUnauthorized = () => {};

export function setDiaryUnauthorizedHandler(fn) {
  onUnauthorized = fn;
}

function getApi() {
  return new ApiClient({ onUnauthorized });
}

const TAB_ACTIVE   = 'flex-1 py-2 rounded-xl text-sm font-semibold transition-all duration-200 bg-brand-500 text-white shadow-sm';
const TAB_INACTIVE = 'flex-1 py-2 rounded-xl text-sm font-semibold transition-all duration-200 text-slate-500 hover:text-slate-700 hover:bg-white/60';

export function switchTab(tab) {
  const isAnalysis = tab === 'analysis';

  tabBtnAnalysis.className = isAnalysis ? TAB_ACTIVE : TAB_INACTIVE;
  tabBtnDiary.className    = isAnalysis ? TAB_INACTIVE : TAB_ACTIVE;

  tabAnalysis.classList.toggle('hidden', !isAnalysis);
  tabDiary.classList.toggle('hidden', isAnalysis);

  if (!isAnalysis) loadDiary();
}

tabBtnAnalysis.addEventListener('click', () => switchTab('analysis'));
tabBtnDiary.addEventListener('click',   () => switchTab('diary'));

export async function loadDiary() {
  diaryState.setState('loading');
  diaryList.innerHTML = '';

  try {
    const items = await getApi().get(ENDPOINTS.history);
    if (!items.length) {
      diaryState.setState('empty');
    } else {
      diaryList.innerHTML = '';
      
      items.forEach(item => diaryList.appendChild(renderDiaryCard(item)));
      diaryState.setState('content');
      attachToggleListeners();
    }
  } catch (err) {
    showDiaryError(err);
  }
}

function showDiaryError(err) {
  if (err instanceof NetworkError || err instanceof ApiError) {
    if (err instanceof ApiError && err.status === 401) {
      renderAuthError(
        diaryError,
        'Сесія завершена',
        'Токен недійсний або вичерпано термін дії. Увійдіть повторно.'
      );
    } else if (err instanceof ApiError) {
      diaryError.innerHTML = `<p class="font-semibold">Помилка сервера</p><p class="mt-0.5">${escHtml(err.message)}</p>`;
    } else {
      diaryError.innerHTML = `<p class="font-semibold">Сервер недоступний</p><p class="mt-0.5">${escHtml(err.message)}</p>`;
    }
  } else {
    diaryError.innerHTML = `<p>Виникла помилка: ${escHtml(err.message)}</p>`;
  }

  diaryState.setState('error');
}

function renderAuthError(container, title, message) {
  const fragment = cloneTemplate('tpl-auth-error-panel');
  
  fragment.querySelector('[data-bind="title"]').textContent   = title;
  fragment.querySelector('[data-bind="message"]').textContent = message;
  
  container.innerHTML = '';
  
  container.appendChild(fragment);
}

function renderDiaryCard(item) {
  const fragment = cloneTemplate('tpl-diary-card');

  const date = new Date(item.created_at).toLocaleString('uk-UA', {
    day: '2-digit', month: 'long', year: 'numeric',
    hour: '2-digit', minute: '2-digit',
    timeZone: 'Europe/Kyiv',
  });

  fragment.querySelector('[data-bind="date"]').textContent = date;

  const badgesContainer = fragment.querySelector('[data-bind="badges"]');
  
  const badgeDefs = [
    { label: 'Запалення',   value: item.lesion_count.toFixed(1),  color: 'bg-rose-50 text-rose-700 border-rose-200' },
    { label: 'Почервоніння', value: item.redness_score.toFixed(1), color: getBadgeColor(item.redness_score, 'redness') },
    { label: 'Жирність',    value: item.oiliness_score.toFixed(1), color: getBadgeColor(item.oiliness_score, 'oiliness') },
    { label: 'Зморшки',     value: item.wrinkle_score.toFixed(1),  color: getBadgeColor(item.wrinkle_score, 'wrinkle') },
  ];

  badgeDefs.forEach(({ label, value, color }) => {
    const badgeFrag = cloneTemplate('tpl-diary-badge');
    const span = badgeFrag.querySelector('span');
    
    span.classList.add(...color.trim().split(/\s+/));
    
    span.querySelector('[data-bind="label"]').textContent = label;
    span.querySelector('[data-bind="value"]').textContent = value;
    
    badgesContainer.appendChild(badgeFrag);
  });

  const recSlot = fragment.querySelector('[data-bind="recommendation"]');
  
  if (item.routine_text) {
    const recFrag = cloneTemplate('tpl-diary-rec');
    const recBody   = recFrag.querySelector('[data-bind="rec-body"]');
    const recToggle = recFrag.querySelector('[data-bind="rec-toggle"]');
    recBody.innerHTML = simpleMarkdown(item.routine_text);
    recBody.id        = `diary-rec-body-${item.id}`;
    recToggle.dataset.id = item.id;
    recSlot.appendChild(recFrag);
  } else {
    recSlot.innerHTML = '<p class="mt-3 text-xs text-slate-400 italic">Рекомендація відсутня</p>';
  }

  return fragment;
}

function attachToggleListeners() {
  diaryList.querySelectorAll('.diary-rec-toggle').forEach(btn => {
    btn.addEventListener('click', () => {
      const body     = document.getElementById(`diary-rec-body-${btn.dataset.id}`);
      const isHidden = body.classList.contains('hidden');
  
      body.classList.toggle('hidden', !isHidden);
  
      btn.textContent = isHidden ? 'Сховати рекомендацію' : 'Показати рекомендацію';
    });
  });
}
