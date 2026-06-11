export function show(el) {
  el.classList.remove('hidden');
}

export function hide(el) {
  el.classList.add('hidden');
}

export function showFlex(el) {
  el.classList.remove('hidden');
  el.classList.add('flex');
}

export function hideFlex(el) {
  el.classList.add('hidden');
  el.classList.remove('flex');
}

export function showGrid(el) {
  el.classList.remove('hidden');
  el.classList.add('grid');
}

export function hideGrid(el) {
  el.classList.add('hidden');
  el.classList.remove('grid');
}

export class UIStateManager {
  #states;

  constructor(states) {
    this.#states = states;
  }

  setState(active) {
    for (const [key, { el, display = 'block' }] of Object.entries(this.#states)) {
      if (key === active) {
        el.classList.remove('hidden');
        
        if (display !== 'block') el.classList.add(display);
      } else {
        el.classList.add('hidden');
        
        if (display !== 'block') el.classList.remove(display);
      }
    }
  }

  hideAll() {
    for (const { el, display = 'block' } of Object.values(this.#states)) {
      el.classList.add('hidden');

      if (display !== 'block') el.classList.remove(display);
    }
  }
}

export function cloneTemplate(id) {
  const tpl = document.getElementById(id);
  
  if (!tpl) throw new Error(`Template #${id} not found`);
  return tpl.content.cloneNode(true);
}
