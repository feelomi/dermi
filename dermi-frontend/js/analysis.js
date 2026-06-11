import { ApiClient, ApiError, NetworkError } from './api.js';
import { ENDPOINTS } from './config.js';
import { UIStateManager, show, hide, showFlex, hideFlex, showGrid, hideGrid, cloneTemplate } from './ui.js';
import { clamp, getBarColor, simpleMarkdown, escHtml } from './utils.js';

const fileInput = document.getElementById('file-input');
const dropzone = document.getElementById('dropzone');
const previewContainer = document.getElementById('preview-container');
const previewImage = document.getElementById('preview-image');
const removeBtn = document.getElementById('remove-btn');
const analyseBtn = document.getElementById('analyse-btn');
const resultContainer = document.getElementById('result-container');
const faceWarning = document.getElementById('face-warning');
const resultCards = document.getElementById('result-cards');
const resultError = document.getElementById('result-error');
const photoQualityWarning = document.getElementById('photo-quality-warning');
const photoQualityText = document.getElementById('photo-quality-text');
const lesionValue = document.getElementById('lesion-value');
const rednessValue = document.getElementById('redness-value');
const rednessBar = document.getElementById('redness-bar');
const oilinessValue = document.getElementById('oiliness-value');
const oilinessBar = document.getElementById('oiliness-bar');
const wrinkleValue = document.getElementById('wrinkle-value');
const wrinkleBar = document.getElementById('wrinkle-bar');
const recContainer = document.getElementById('recommendation-container');
const recLoading = document.getElementById('recommendation-loading');
const recContent = document.getElementById('recommendation-content');
const recText = document.getElementById('recommendation-text');
const recError = document.getElementById('recommendation-error');
const magnifier = document.getElementById('magnifier');

let selectedFile = null;

const recState = new UIStateManager({
  loading: { el: recLoading, display: 'flex' },
  content: { el: recContent },
  error: { el: recError, display: 'flex' },
});

let onUnauthorized = () => { };

export function setAnalysisUnauthorizedHandler(fn) {
  onUnauthorized = fn;
}

function getApi() {
  return new ApiClient({ onUnauthorized });
}

fileInput.addEventListener('change', () => {
  const file = fileInput.files[0];

  if (file) handleFile(file);
});

dropzone.addEventListener('dragover', (e) => {
  e.preventDefault();
  dropzone.classList.add('border-brand-400', 'bg-brand-100');
});

dropzone.addEventListener('dragleave', () => {
  dropzone.classList.remove('border-brand-400', 'bg-brand-100');
});

dropzone.addEventListener('drop', (e) => {
  e.preventDefault();
  dropzone.classList.remove('border-brand-400', 'bg-brand-100');

  const file = e.dataTransfer?.files[0];

  if (file && file.type.startsWith('image/')) handleFile(file);
});

function handleFile(file) {
  selectedFile = file;

  hideFlex(photoQualityWarning);

  const reader = new FileReader();

  reader.onload = (e) => {
    previewImage.src = e.target.result;
    show(previewContainer);
    hide(dropzone);
  };

  reader.readAsDataURL(file);

  analyseBtn.disabled = false;

  hideResult();
}

removeBtn.addEventListener('click', resetState);

previewImage.addEventListener('mousemove', (e) => {
  const rect = previewImage.getBoundingClientRect();
  const x = e.clientX - rect.left;
  const y = e.clientY - rect.top;
  const bgX = (x / rect.width) * 100;
  const bgY = (y / rect.height) * 100;
  const zoom = 4;
  magnifier.style.display = 'block';
  magnifier.style.left = x + 'px';
  magnifier.style.top = y + 'px';
  magnifier.style.backgroundImage = `url('${previewImage.src}')`;
  magnifier.style.backgroundSize = `${rect.width * zoom}px ${rect.height * zoom}px`;
  magnifier.style.backgroundPosition = `${bgX}% ${bgY}%`;
});

previewImage.addEventListener('mouseleave', () => {magnifier.style.display = 'none';});

export function resetState() {
  selectedFile = null;
  fileInput.value = '';
  previewImage.src = '';

  hide(previewContainer);
  show(dropzone);
  hideFlex(photoQualityWarning);

  analyseBtn.disabled = true;

  hideResult();
}

analyseBtn.addEventListener('click', async () => {
  if (!selectedFile) return;

  setLoading(true);
  hideResult();

  const formData = new FormData();

  formData.append('file', selectedFile);

  try {
    const data = await getApi().postMultipart(ENDPOINTS.predict, formData);

    if (data.status === 'success') {
      showSuccess(data);
    } else {
      showAnalysisError('Неочікувана відповідь від сервера.');
    }
  } catch (err) {
    if (err instanceof ApiError && err.status === 401) return;

    if (err instanceof ApiError && err.status === 400) {
      showPhotoQualityWarning(err.message);
      resetState();
      return;
    }

    showAnalysisError(err instanceof NetworkError || err instanceof ApiError ? err.message : `Виникла помилка: ${escHtml(err.message)}`);
  } finally {
    setLoading(false);
  }
});

function setLoading(loading) {
  analyseBtn.disabled = loading;

  if (loading) {
    const frag = cloneTemplate('tpl-loading-spinner');
    analyseBtn.textContent = '';

    analyseBtn.appendChild(frag);
  } else {
    analyseBtn.textContent = 'Аналізувати';
  }
}

function showSuccess({ face_detected, lesion_count, redness_score, oiliness_score, wrinkle_score }) {
  show(resultContainer);

  if (face_detected) hideFlex(faceWarning); else showFlex(faceWarning);

  hide(resultError);
  showGrid(resultCards);

  lesionValue.textContent = lesion_count.toFixed(1);

  setMetric(rednessValue, rednessBar, redness_score, 'redness');
  setMetric(oilinessValue, oilinessBar, oiliness_score, 'oiliness');
  setMetric(wrinkleValue, wrinkleBar, wrinkle_score, 'wrinkle');

  fetchRecommendation({ lesion_count, redness_score, oiliness_score, wrinkle_score });
}

function setMetric(valueEl, barEl, score, type) {
  valueEl.textContent = score.toFixed(1);
  barEl.style.width = `${clamp(score)}%`;
  barEl.className = `h-full rounded-full transition-all duration-700 ${getBarColor(score, type)}`;
}

function showPhotoQualityWarning(message) {
  photoQualityText.textContent = message;

  showFlex(photoQualityWarning);
}

function showAnalysisError(message) {
  show(resultContainer);
  hideFlex(faceWarning);
  hideGrid(resultCards);

  const frag = cloneTemplate('tpl-error-panel');

  frag.querySelector('[data-bind="title"]').textContent = 'Щось пішло не так';
  frag.querySelector('[data-bind="message"]').textContent = message;
  resultError.innerHTML = '';

  resultError.appendChild(frag);
  show(resultError);
}

function hideResult() {
  hide(resultContainer);
  hideFlex(faceWarning);
  hideGrid(resultCards);
  hide(resultError);

  lesionValue.textContent = '—';
  rednessValue.textContent = '—';
  rednessBar.style.width = '0%';
  oilinessValue.textContent = '—';
  oilinessBar.style.width = '0%';
  wrinkleValue.textContent = '—';
  wrinkleBar.style.width = '0%';

  hideRecommendation();
}

async function fetchRecommendation({ lesion_count, redness_score, oiliness_score, wrinkle_score }) {
  show(recContainer);

  requestAnimationFrame(() => requestAnimationFrame(() => {
    recContainer.classList.remove('opacity-0', 'translate-y-2');
  }));

  recState.setState('loading');

  try {
    const data = await getApi().post(ENDPOINTS.recommendation, { lesion_count, redness_score, oiliness_score, wrinkle_score });

    if (data.routine_text) {
      recText.innerHTML = simpleMarkdown(data.routine_text);

      recState.setState('content');
    } else {
      recState.setState('error');
      recError.querySelector('span').textContent = 'Порожня відповідь від сервера.';
    }
  } catch (err) {
    if (err instanceof ApiError && err.status === 401) return;

    recState.setState('error');
    recError.querySelector('span').textContent = err instanceof NetworkError || err instanceof ApiError ? err.message : `Виникла помилка: ${err.message}`;
  }
}

function hideRecommendation() {
  recContainer.classList.add('hidden', 'opacity-0', 'translate-y-2');
  recState.hideAll();

  recText.innerHTML = '';
}
