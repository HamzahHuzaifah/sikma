// ----------------------------------------------------
// 0. Toast Notifications for Success / Error
// ----------------------------------------------------
function showToast(message, type = 'success') {
  let container = document.getElementById('toast-container');
  if (!container) {
    container = document.createElement('div');
    container.id = 'toast-container';
    container.className = 'fixed top-4 right-4 z-[10000] flex flex-col gap-3 pointer-events-none no-print';
    document.body.appendChild(container);
  }

  const toast = document.createElement('div');
  const isSuccess = type === 'success';
  
  const bgColor = isSuccess ? 'bg-emerald-50 border-emerald-100 text-emerald-600' : 'bg-rose-50 border-rose-100 text-rose-600';
  const icon = isSuccess ? 'bi-check-circle-fill' : 'bi-exclamation-triangle-fill';
  
  toast.className = `flex items-center gap-3 p-4 rounded-xl shadow-lg border ${bgColor} font-semibold text-sm transform transition-all duration-300 translate-x-full opacity-0 pointer-events-auto min-w-[300px] max-w-md`;
  
  toast.innerHTML = `
    <i class="bi ${icon} text-lg"></i>
    <span class="flex-1">${message}</span>
    <button class="text-current opacity-50 hover:opacity-100 transition-opacity ml-2">
      <i class="bi bi-x-lg text-xs"></i>
    </button>
  `;
  
  container.appendChild(toast);
  
  const closeBtn = toast.querySelector('button');
  closeBtn.onclick = () => {
    toast.classList.add('translate-x-full', 'opacity-0');
    setTimeout(() => toast.remove(), 300);
  };
  
  requestAnimationFrame(() => {
    toast.classList.remove('translate-x-full', 'opacity-0');
  });
  
  setTimeout(() => {
    if (toast.parentElement) {
      toast.classList.add('translate-x-full', 'opacity-0');
      setTimeout(() => toast.remove(), 300);
    }
  }, 4000);
}

document.addEventListener('DOMContentLoaded', () => {
  const params = new URLSearchParams(window.location.search);
  const successMsg = params.get('success');
  const errorMsg = params.get('error');
  
  if (successMsg) showToast(successMsg, 'success');
  if (errorMsg) showToast(errorMsg, 'error');
  
  if (successMsg || errorMsg) {
    params.delete('success');
    params.delete('error');
    const newUrl = window.location.pathname + (params.toString() ? '?' + params.toString() : '');
    window.history.replaceState({}, '', newUrl);
  }
});

// ----------------------------------------------------
// 1. Custom Alert & Confirm Modals (Tailwind CSS)
// ----------------------------------------------------
function showCustomConfirm(message, onConfirm, okText = 'Hapus', onCancel = null) {
  const modal = document.getElementById('custom-confirm-modal');
  const content = document.getElementById('custom-confirm-content');
  const msgEl = document.getElementById('custom-confirm-message');
  const okBtn = document.getElementById('custom-confirm-ok');
  const okBtnText = document.getElementById('custom-confirm-ok-text');
  const okBtnIcon = document.getElementById('custom-confirm-ok-icon');
  const cancelBtn = document.getElementById('custom-confirm-cancel');
  const closeBtn = document.getElementById('custom-confirm-close');
  const iconContainer = document.getElementById('custom-confirm-icon-container');
  const icon = document.getElementById('custom-confirm-icon');
  const titleEl = document.getElementById('custom-confirm-title');
  
  if (!modal || !content || !msgEl || !okBtn || !cancelBtn) {
    // Fallback if modal DOM is not ready
    if (confirm(message.split('|')[0])) {
      if (onConfirm) onConfirm();
    } else {
      if (onCancel) onCancel();
    }
    return;
  }

  // Cek apakah ada format pipe (Message|ButtonText|Title)
  let cleanMessage = message;
  let customOkText = okText;
  let customTitle = 'Konfirmasi Tindakan';

  if (typeof message === 'string' && message.includes('|')) {
    const parts = message.split('|');
    cleanMessage = parts[0].trim();
    if (parts[1]) customOkText = parts[1].trim();
    if (parts[2]) customTitle = parts[2].trim();
  }

  // Format quotes inside message for better visual prominence
  const formattedHtml = cleanMessage.replace(/"([^"]+)"/g, '<span class="font-bold text-slate-800 bg-slate-100 px-1.5 py-0.5 rounded-lg border border-slate-200/60">"$1"</span>');
  msgEl.innerHTML = formattedHtml;
  
  if (okBtnText) {
    okBtnText.textContent = customOkText;
  } else {
    okBtn.textContent = customOkText;
  }
  
  if (titleEl) titleEl.textContent = customTitle;

  // Sesuaikan warna tombol & ikon secara dinamis
  const textCheck = (cleanMessage + ' ' + customOkText + ' ' + customTitle).toLowerCase();
  const isDanger = textCheck.includes('hapus') || textCheck.includes('delete') || textCheck.includes('batal');
  const isWarning = textCheck.includes('peringatan') || textCheck.includes('eksekusi') || textCheck.includes('tutup buku') || textCheck.includes('rollover') || textCheck.includes('pindah');

  if (iconContainer && icon && okBtn) {
    if (isDanger) {
      iconContainer.className = 'w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 shadow-sm bg-rose-50 text-rose-600 border border-rose-100/80 transition-colors duration-150';
      icon.className = 'bi bi-trash3-fill text-2xl';
      okBtn.className = 'px-5 py-2.5 rounded-xl text-sm font-semibold text-white bg-rose-600 hover:bg-rose-700 active:scale-95 transition duration-150 shadow-md shadow-rose-200 flex items-center gap-2 cursor-pointer';
      if (okBtnIcon) okBtnIcon.className = 'bi bi-trash3 text-sm';
    } else if (isWarning) {
      iconContainer.className = 'w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 shadow-sm bg-amber-50 text-amber-600 border border-amber-100/80 transition-colors duration-150';
      icon.className = 'bi bi-exclamation-triangle-fill text-2xl';
      okBtn.className = 'px-5 py-2.5 rounded-xl text-sm font-semibold text-white bg-amber-600 hover:bg-amber-700 active:scale-95 transition duration-150 shadow-md shadow-amber-200 flex items-center gap-2 cursor-pointer';
      if (okBtnIcon) okBtnIcon.className = 'bi bi-arrow-right text-sm';
    } else {
      iconContainer.className = 'w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 shadow-sm bg-indigo-50 text-indigo-600 border border-indigo-100/80 transition-colors duration-150';
      icon.className = 'bi bi-question-circle-fill text-2xl';
      okBtn.className = 'px-5 py-2.5 rounded-xl text-sm font-semibold text-white bg-indigo-600 hover:bg-indigo-700 active:scale-95 transition duration-150 shadow-md shadow-indigo-200 flex items-center gap-2 cursor-pointer';
      if (okBtnIcon) okBtnIcon.className = 'bi bi-check2 text-base';
    }
  }

  // Open modal animation
  modal.classList.remove('hidden');
  void modal.offsetHeight; // force reflow
  modal.classList.remove('opacity-0');
  content.classList.remove('scale-95');
  content.classList.add('scale-100');
  okBtn.focus();

  let resolved = false;
  const keyHandler = (e) => {
    if (e.key === 'Escape') {
      cleanupAndClose(false);
    }
  };

  const cleanupAndClose = (confirmed) => {
    if (resolved) return;
    resolved = true;
    window.removeEventListener('keydown', keyHandler);

    modal.classList.add('opacity-0');
    content.classList.remove('scale-100');
    content.classList.add('scale-95');
    setTimeout(() => {
      modal.classList.add('hidden');
    }, 200);

    if (confirmed) {
      if (onConfirm) onConfirm();
    } else {
      if (onCancel) onCancel();
    }
  };

  window.addEventListener('keydown', keyHandler);

  okBtn.onclick = () => cleanupAndClose(true);
  cancelBtn.onclick = () => cleanupAndClose(false);
  if (closeBtn) closeBtn.onclick = () => cleanupAndClose(false);

  modal.onclick = (e) => {
    if (e.target === modal) {
      cleanupAndClose(false);
    }
  };
}

// Global Promise-based confirmation dialog for async/await calls
window.customConfirm = function(message, okText = 'Hapus', title = null) {
  return new Promise((resolve) => {
    let fullMsg = message;
    if (title && !message.includes('|')) {
      fullMsg = `${message}|${okText}|${title}`;
    }
    showCustomConfirm(
      fullMsg,
      () => resolve(true),
      okText,
      () => resolve(false)
    );
  });
};

function showCustomAlert(message, title = null, onOk = null) {
  const modal = document.getElementById('custom-alert-modal');
  const content = document.getElementById('custom-alert-content');
  const msgEl = document.getElementById('custom-alert-message');
  const titleEl = document.getElementById('custom-alert-title');
  const subtitleEl = document.getElementById('custom-alert-subtitle');
  const iconContainer = document.getElementById('custom-alert-icon-container');
  const icon = document.getElementById('custom-alert-icon');
  const okBtn = document.getElementById('custom-alert-ok');
  const closeBtn = document.getElementById('custom-alert-close');
  
  if (!modal || !content || !msgEl || !titleEl || !okBtn) {
    return alert(message);
  }

  const msgStr = typeof message === 'string' ? message : JSON.stringify(message);
  const msgLower = msgStr.toLowerCase();
  const isSuccess = msgLower.includes('berhasil') || msgLower.includes('sukses');
  const isError = msgLower.includes('gagal') || msgLower.includes('kesalahan') || msgLower.includes('error');
  const isWarning = msgLower.includes('peringatan') || msgLower.includes('perhatian') || msgLower.includes('wajib') || msgLower.includes('terlebih dahulu');

  let defaultTitle = 'Pemberitahuan';
  let defaultSubtitle = 'Informasi sistem SIKMA';
  if (isSuccess) {
    defaultTitle = 'Berhasil!';
    defaultSubtitle = 'Tindakan Anda telah berhasil dijalankan';
  } else if (isError) {
    defaultTitle = 'Terjadi Kesalahan';
    defaultSubtitle = 'Sistem tidak dapat memproses permintaan';
  } else if (isWarning) {
    defaultTitle = 'Perhatian';
    defaultSubtitle = 'Mohon periksa kembali input Anda';
  }

  titleEl.textContent = title || defaultTitle;
  if (subtitleEl) subtitleEl.textContent = defaultSubtitle;

  // Format quotes nicely
  const formattedHtml = msgStr.replace(/"([^"]+)"/g, '<span class="font-bold text-slate-800 bg-slate-100 px-1.5 py-0.5 rounded-lg border border-slate-200/60">"$1"</span>');
  msgEl.innerHTML = formattedHtml;

  if (iconContainer && icon) {
    if (isSuccess) {
      iconContainer.className = 'w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 shadow-sm bg-emerald-50 text-emerald-600 border border-emerald-100/80 transition-colors duration-150';
      icon.className = 'bi bi-check-circle-fill text-2xl';
      okBtn.className = 'px-5 py-2.5 rounded-xl text-sm font-semibold text-white bg-emerald-600 hover:bg-emerald-700 active:scale-95 transition duration-150 shadow-md shadow-emerald-200 flex items-center gap-2 cursor-pointer';
    } else if (isError) {
      iconContainer.className = 'w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 shadow-sm bg-rose-50 text-rose-600 border border-rose-100/80 transition-colors duration-150';
      icon.className = 'bi bi-x-circle-fill text-2xl';
      okBtn.className = 'px-5 py-2.5 rounded-xl text-sm font-semibold text-white bg-rose-600 hover:bg-rose-700 active:scale-95 transition duration-150 shadow-md shadow-rose-200 flex items-center gap-2 cursor-pointer';
    } else if (isWarning) {
      iconContainer.className = 'w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 shadow-sm bg-amber-50 text-amber-600 border border-amber-100/80 transition-colors duration-150';
      icon.className = 'bi bi-exclamation-triangle-fill text-2xl';
      okBtn.className = 'px-5 py-2.5 rounded-xl text-sm font-semibold text-white bg-amber-600 hover:bg-amber-700 active:scale-95 transition duration-150 shadow-md shadow-amber-200 flex items-center gap-2 cursor-pointer';
    } else {
      iconContainer.className = 'w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 shadow-sm bg-indigo-50 text-indigo-600 border border-indigo-100/80 transition-colors duration-150';
      icon.className = 'bi bi-info-circle-fill text-2xl';
      okBtn.className = 'px-5 py-2.5 rounded-xl text-sm font-semibold text-white bg-indigo-600 hover:bg-indigo-700 active:scale-95 transition duration-150 shadow-md shadow-indigo-200 flex items-center gap-2 cursor-pointer';
    }
  }

  // Open modal animation
  modal.classList.remove('hidden');
  void modal.offsetHeight;
  modal.classList.remove('opacity-0');
  content.classList.remove('scale-95');
  content.classList.add('scale-100');
  okBtn.focus();

  let closed = false;
  const keyHandler = (e) => {
    if (e.key === 'Escape' || e.key === 'Enter') {
      closeAlert();
    }
  };

  const closeAlert = () => {
    if (closed) return;
    closed = true;
    window.removeEventListener('keydown', keyHandler);

    modal.classList.add('opacity-0');
    content.classList.remove('scale-100');
    content.classList.add('scale-95');
    setTimeout(() => {
      modal.classList.add('hidden');
    }, 200);

    if (onOk) onOk();
  };

  window.addEventListener('keydown', keyHandler);
  okBtn.onclick = closeAlert;
  if (closeBtn) closeBtn.onclick = closeAlert;

  modal.onclick = (e) => {
    if (e.target === modal) closeAlert();
  };
}

// Global Promise-based alert
window.customAlert = function(message, title = null) {
  return new Promise((resolve) => {
    showCustomAlert(message, title, () => resolve());
  });
};

// Override standard window.alert with custom Tailwind Alert Modal
window.alert = function(message, title = null) {
  showCustomAlert(message, title);
};

// Universal interceptor for forms with onsubmit containing confirm(...)
function setupFormConfirmInterception() {
  document.querySelectorAll('form').forEach(form => {
    const onsubmitAttr = form.getAttribute('onsubmit');
    if (onsubmitAttr && onsubmitAttr.includes('confirm(') && !form.dataset.confirmSetup) {
      form.dataset.confirmSetup = 'true';
      const match = onsubmitAttr.match(/confirm\(['"](.+?)['"]\)/);
      let rawMsg = 'Apakah Anda yakin ingin melakukan tindakan ini?';
      if (match && match[1]) {
        rawMsg = match[1];
      }
      form.dataset.confirmPayload = rawMsg;
      form.removeAttribute('onsubmit');
      form.onsubmit = null;

      form.addEventListener('submit', function(e) {
        if (form.dataset.confirmApproved === 'true') {
          return true;
        }
        e.preventDefault();
        e.stopImmediatePropagation();

        showCustomConfirm(form.dataset.confirmPayload, () => {
          form.dataset.confirmApproved = 'true';
          form.submit();
        });
      });
    }
  });
}

// Intercept form submissions during capture-phase click to catch submit buttons immediately
document.addEventListener('click', function(e) {
  const submitBtn = e.target.closest('button[type="submit"], input[type="submit"], button:not([type])');
  if (!submitBtn) return;
  const form = submitBtn.closest('form');
  if (!form) return;

  const onsubmitAttr = form.getAttribute('onsubmit');
  if (onsubmitAttr && onsubmitAttr.includes('confirm(')) {
    e.preventDefault();
    e.stopImmediatePropagation();

    const match = onsubmitAttr.match(/confirm\(['"](.+?)['"]\)/);
    let rawMsg = 'Apakah Anda yakin ingin melakukan tindakan ini?';
    if (match && match[1]) {
      rawMsg = match[1];
    }
    form.removeAttribute('onsubmit');
    form.onsubmit = null;

    showCustomConfirm(rawMsg, () => {
      form.dataset.confirmApproved = 'true';
      form.submit();
    });
  }
}, true);

// Run interception on load and when DOM is populated
document.addEventListener('DOMContentLoaded', setupFormConfirmInterception);
setTimeout(setupFormConfirmInterception, 100);
setTimeout(setupFormConfirmInterception, 500);

// ----------------------------------------------------
// 2. Custom select dropdown using Tailwind CSS
// ----------------------------------------------------
class TailwindSelect {
  constructor(selectElement) {
    this.select = selectElement;
    if (this.select.dataset.tailwindSelectInitialized) return;
    this.select.dataset.tailwindSelectInitialized = 'true';
    this.select.tailwindSelect = this;
    
    // Hide original select but keep it focusable for HTML5 validation
    // Using display: none breaks form submission if the select is required but empty.
    this.select.style.position = 'absolute';
    this.select.style.opacity = '0';
    this.select.style.width = '1px';
    this.select.style.height = '1px';
    this.select.style.zIndex = '-1';
    this.select.style.pointerEvents = 'none';
    
    // Create wrapper
    this.wrapper = document.createElement('div');
    this.wrapper.className = 'relative w-full';
    this.select.parentNode.insertBefore(this.wrapper, this.select);
    this.wrapper.appendChild(this.select);
    
    // Create trigger button
    this.button = document.createElement('button');
    this.button.type = 'button';
    
    // Copy some classes from original select or use default style matching SIKMA
    this.button.className = 'w-full flex items-center justify-between bg-white border border-slate-200 rounded-xl px-4 py-2.5 text-sm shadow-sm focus:border-indigo-500 focus:ring-4 focus:ring-indigo-500/10 outline-none transition duration-150 cursor-pointer disabled:bg-slate-50 disabled:text-slate-400 disabled:cursor-not-allowed';
    
    this.buttonText = document.createElement('span');
    this.buttonText.className = 'truncate';
    this.button.appendChild(this.buttonText);
    
    this.chevron = document.createElement('i');
    this.chevron.className = 'bi bi-chevron-down text-xs text-slate-400 ml-2 transition-transform duration-200';
    this.button.appendChild(this.chevron);
    
    this.wrapper.appendChild(this.button);
    
    // Create menu dropdown container
    this.menuContainer = document.createElement('div');
    this.menuContainer.className = 'hidden absolute left-0 right-0 mt-1 bg-white border border-slate-200 rounded-xl shadow-lg z-[999] transition duration-150 flex flex-col overflow-hidden';
    this.wrapper.appendChild(this.menuContainer);
    
    // Create search wrapper
    this.searchWrapper = document.createElement('div');
    this.searchWrapper.className = 'p-2 border-b border-slate-100 bg-slate-50/50';
    this.searchInput = document.createElement('input');
    this.searchInput.type = 'text';
    this.searchInput.placeholder = 'Ketik untuk mencari...';
    this.searchInput.className = 'w-full px-3 py-1.5 text-sm border border-slate-200 rounded-lg focus:outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 transition-all bg-white';
    this.searchInput.addEventListener('click', (e) => e.stopPropagation());
    this.searchInput.addEventListener('input', (e) => this.filterOptions(e.target.value));
    
    this.searchWrapper.appendChild(this.searchInput);
    this.menuContainer.appendChild(this.searchWrapper);

    // Create menu dropdown items container
    this.menu = document.createElement('div');
    this.menu.className = 'max-h-60 overflow-y-auto py-1';
    this.menuContainer.appendChild(this.menu);
    
    // Bind events
    this.button.addEventListener('click', (e) => {
      e.stopPropagation();
      if (this.select.disabled) return;
      this.toggleMenu();
    });
    
    document.addEventListener('click', (e) => {
      if (!this.wrapper.contains(e.target)) {
        this.closeMenu();
      }
    });
    
    // Initial sync
    this.syncOptions();
    this.syncValue();
    this.syncDisabled();
    
    // Observe mutation changes on options
    this.observer = new MutationObserver(() => {
      this.syncOptions();
      this.syncValue();
      this.syncDisabled();
    });
    this.observer.observe(this.select, { childList: true, attributes: true, attributeFilter: ['disabled'] });
    
    // Hook value property setter on original select to auto update our custom UI
    const self = this;
    const valueDescriptor = Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, 'value');
    if (valueDescriptor) {
      Object.defineProperty(this.select, 'value', {
        get: function() {
          return valueDescriptor.get.call(this);
        },
        set: function(val) {
          valueDescriptor.set.call(this, val);
          self.syncValue();
        }
      });
    }
    
    const disabledDescriptor = Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, 'disabled');
    if (disabledDescriptor) {
      Object.defineProperty(this.select, 'disabled', {
        get: function() {
          return disabledDescriptor.get.call(this);
        },
        set: function(val) {
          disabledDescriptor.set.call(this, val);
          self.syncDisabled();
        }
      });
    }
    
    const indexDescriptor = Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, 'selectedIndex');
    if (indexDescriptor) {
      Object.defineProperty(this.select, 'selectedIndex', {
        get: function() {
          return indexDescriptor.get.call(this);
        },
        set: function(val) {
          indexDescriptor.set.call(this, val);
          self.syncValue();
        }
      });
    }
  }
  
  toggleMenu() {
    // Close other TailwindSelect menus
    document.querySelectorAll('[data-tailwind-select-initialized]').forEach(el => {
      if (el !== this.select && el.tailwindSelect) {
        el.tailwindSelect.closeMenu();
      }
    });
    
    const isHidden = this.menuContainer.classList.contains('hidden');
    if (isHidden) {
      this.openMenu();
    } else {
      this.closeMenu();
    }
  }
  
  openMenu() {
    this.menuContainer.classList.remove('hidden');
    this.chevron.classList.add('rotate-180');
    this.button.classList.add('border-indigo-500', 'ring-4', 'ring-indigo-500/10');
    
    this.searchInput.value = '';
    this.filterOptions('');
    
    // Tampilkan search box hanya jika opsi lebih dari 5
    if (this.select.options.length > 5) {
      this.searchWrapper.style.display = '';
      setTimeout(() => this.searchInput.focus(), 50);
    } else {
      this.searchWrapper.style.display = 'none';
    }
  }
  
  closeMenu() {
    this.menuContainer.classList.add('hidden');
    this.chevron.classList.remove('rotate-180');
    this.button.classList.remove('border-indigo-500', 'ring-4', 'ring-indigo-500/10');
  }

  filterOptions(query) {
    const q = query.toLowerCase();
    const items = Array.from(this.menu.children);
    
    if (items.length === 1 && items[0].tagName === 'DIV' && !items[0].classList.contains('no-results-msg')) return;
    
    let visibleCount = 0;
    
    items.forEach(item => {
      if (item.tagName !== 'BUTTON') return;
      
      const text = item.textContent.toLowerCase();
      if (text.includes(q)) {
        item.style.display = '';
        visibleCount++;
      } else {
        item.style.display = 'none';
      }
    });

    let noResults = this.menu.querySelector('.no-results-msg');
    if (visibleCount === 0 && items.length > 0) {
      if (!noResults) {
        noResults = document.createElement('div');
        noResults.className = 'no-results-msg px-4 py-2 text-sm text-slate-400 italic';
        noResults.textContent = 'Data tidak ditemukan';
        this.menu.appendChild(noResults);
      }
      noResults.style.display = '';
    } else if (noResults) {
      noResults.style.display = 'none';
    }
  }
  
  syncOptions() {
    this.menu.innerHTML = '';
    const options = Array.from(this.select.options);
    
    if (options.length === 0) {
      const emptyItem = document.createElement('div');
      emptyItem.className = 'px-4 py-2 text-sm text-slate-400 italic';
      emptyItem.textContent = 'Tidak ada pilihan';
      this.menu.appendChild(emptyItem);
      return;
    }
    
    options.forEach(opt => {
      const item = document.createElement('button');
      item.type = 'button';
      item.className = 'w-full text-left px-4 py-2 text-sm text-slate-700 hover:bg-slate-50 transition-colors duration-150 flex items-center justify-between';
      
      if (opt.disabled) {
        item.className += ' opacity-50 cursor-not-allowed';
      }
      
      const textSpan = document.createElement('span');
      textSpan.textContent = opt.textContent;
      item.appendChild(textSpan);
      
      if (opt.selected && opt.value !== '') {
        const checkIcon = document.createElement('i');
        checkIcon.className = 'bi bi-check-lg text-indigo-600 font-bold';
        item.appendChild(checkIcon);
        item.className += ' font-semibold bg-indigo-50/50';
      }
      
      item.addEventListener('click', (e) => {
        e.stopPropagation();
        if (opt.disabled) return;
        
        this.select.value = opt.value;
        // Trigger change event
        this.select.dispatchEvent(new Event('change', { bubbles: true }));
        // Trigger inline onchange if any
        if (typeof this.select.onchange === 'function') {
          this.select.onchange();
        }
        
        this.syncValue();
        this.closeMenu();
      });
      
      this.menu.appendChild(item);
    });
  }
  
  syncValue() {
    const selectedOption = this.select.options[this.select.selectedIndex];
    if (selectedOption) {
      this.buttonText.textContent = selectedOption.textContent;
      if (selectedOption.value === '') {
        this.buttonText.className = 'truncate text-slate-400';
      } else {
        this.buttonText.className = 'truncate text-slate-700 font-medium';
      }
    } else {
      this.buttonText.textContent = '-- Pilih --';
      this.buttonText.className = 'truncate text-slate-400';
    }
    
    const items = Array.from(this.menu.children);
    const options = Array.from(this.select.options);
    
    items.forEach((item, index) => {
      const opt = options[index];
      if (!opt || item.tagName !== 'BUTTON') return;
      
      item.className = 'w-full text-left px-4 py-2 text-sm text-slate-700 hover:bg-slate-50 transition-colors duration-150 flex items-center justify-between';
      if (opt.disabled) {
        item.className += ' opacity-50 cursor-not-allowed';
      }
      
      const checkIcon = item.querySelector('.bi-check-lg');
      if (checkIcon) checkIcon.remove();
      
      if (opt.selected && opt.value !== '') {
        const newCheck = document.createElement('i');
        newCheck.className = 'bi bi-check-lg text-indigo-600 font-bold';
        item.appendChild(newCheck);
        item.className += ' font-semibold bg-indigo-50/50';
      }
    });
  }
  
  syncDisabled() {
    this.button.disabled = this.select.disabled;
    if (this.select.disabled) {
      this.button.className = 'w-full flex items-center justify-between bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-sm shadow-sm text-slate-400 cursor-not-allowed';
    } else {
      this.button.className = 'w-full flex items-center justify-between bg-white border border-slate-200 rounded-xl px-4 py-2.5 text-sm shadow-sm focus:border-indigo-500 focus:ring-4 focus:ring-indigo-500/10 outline-none transition duration-150 cursor-pointer';
    }
  }
}

function initAllTailwindSelects() {
  document.querySelectorAll('select').forEach(select => {
    if (
      select.closest('th.filterable') || 
      select.dataset.tailwindSelectInitialized || 
      select.closest('.flatpickr-calendar') || 
      select.classList.contains('flatpickr-monthDropdown-months') ||
      select.classList.contains('flatpickr-yearDropdown-years')
    ) {
      return;
    }
    new TailwindSelect(select);
  });
}

document.addEventListener('DOMContentLoaded', () => {
  initAllTailwindSelects();
  
  const selectObserver = new MutationObserver((mutations) => {
    mutations.forEach(mutation => {
      mutation.addedNodes.forEach(node => {
        if (node.nodeType === Node.ELEMENT_NODE) {
          if (node.tagName === 'SELECT') {
            if (
              !node.closest('th.filterable') && 
              !node.closest('.flatpickr-calendar') && 
              !node.classList.contains('flatpickr-monthDropdown-months') &&
              !node.classList.contains('flatpickr-yearDropdown-years')
            ) {
              new TailwindSelect(node);
            }
          } else {
            node.querySelectorAll('select').forEach(sel => {
              if (
                !sel.closest('th.filterable') && 
                !sel.closest('.flatpickr-calendar') && 
                !sel.classList.contains('flatpickr-monthDropdown-months') &&
                !sel.classList.contains('flatpickr-yearDropdown-years')
              ) {
                new TailwindSelect(sel);
              }
            });
          }
        }
      });
    });
  });
  
  selectObserver.observe(document.body, { childList: true, subtree: true });
});
