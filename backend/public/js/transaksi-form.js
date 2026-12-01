console.log("SIKMA: transaksi-form.js loaded successfully!");

let isSpmbTutupBuku = false;
async function fetchSpmbStatus() {
  try {
    const spmbBaseUrl = (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1')
      ? 'http://localhost:5000'
      : 'https://spmb.mjic.sch.id';
      
    const response = await fetch(`${spmbBaseUrl}/api/status-buku`);
    if (response.ok) {
      const data = await response.json();
      if (data.success) {
        isSpmbTutupBuku = data.isTutupBuku;
        console.log("SIKMA: SPMB Tutup Buku Status:", isSpmbTutupBuku);
        // Jika lembaga sudah terpilih, render ulang opsi Jenis Transaksi
        const lembagaSelect = document.getElementById('lembagaId_global');
        if (lembagaSelect && lembagaSelect.value) {
            handleLembagaChange(lembagaSelect.value);
        }
      }
    }
  } catch (err) {
    console.error("SIKMA: Failed to fetch SPMB status", err);
  }
}

// Panggil saat script dimuat
fetchSpmbStatus();

const jenisTransaksiSelect = document.getElementById('jenisTransaksi');
const rowNominal = document.getElementById('row_nominal');
const nominalInput = document.getElementById('nominal');

const sectionTagihan = document.getElementById('section_tagihan');
const sectionPemasukan = document.getElementById('section_pemasukan');
const sectionPengeluaran = document.getElementById('section_pengeluaran');
const sectionTabungan = document.getElementById('section_tabungan');
const sectionInfak = document.getElementById('section_infak');
const sectionSetorMadrasah = document.getElementById('section_setor_madrasah');
const sectionSpmb = document.getElementById('section_spmb');

// Input elements inside sections to toggle disabled state (disabled inputs won't be submitted)
const tagihanInputs = sectionTagihan ? sectionTagihan.querySelectorAll('select, textarea, input') : [];
const pemasukanInputs = sectionPemasukan ? sectionPemasukan.querySelectorAll('select, textarea, input') : [];
const pengeluaranInputs = sectionPengeluaran ? sectionPengeluaran.querySelectorAll('select, textarea, input') : [];
const tabunganInputs = sectionTabungan ? sectionTabungan.querySelectorAll('select, textarea, input') : [];
const infakInputs = sectionInfak ? sectionInfak.querySelectorAll('select, textarea, input') : [];
const setorMadrasahInputs = sectionSetorMadrasah ? sectionSetorMadrasah.querySelectorAll('select, textarea, input') : [];
const spmbInputs = sectionSpmb ? sectionSpmb.querySelectorAll('select, textarea, input') : [];

function disableInputs(inputs) {
  inputs.forEach(input => {
    input.disabled = true;
    input.removeAttribute('required');
    // Mencegah field yang di-disable agar benar-benar tidak dikirim (mencegah duplikat name seperti santriId menjadi array)
    if (input.hasAttribute('name')) {
      input.setAttribute('data-name', input.getAttribute('name'));
      input.removeAttribute('name');
    }
  });
}

function enableInputs(inputs, requiredIds = []) {
  inputs.forEach(input => {
    input.disabled = false;
    if (input.hasAttribute('data-name')) {
      input.setAttribute('name', input.getAttribute('data-name'));
    }
    if (requiredIds.includes(input.id) || input.hasAttribute('data-force-required')) {
      input.setAttribute('required', 'true');
    }
  });
}

// Pre-disable all sections by default
if (tagihanInputs.length) disableInputs(tagihanInputs);
if (pemasukanInputs.length) disableInputs(pemasukanInputs);
if (pengeluaranInputs.length) disableInputs(pengeluaranInputs);
if (tabunganInputs.length) disableInputs(tabunganInputs);
if (infakInputs.length) disableInputs(infakInputs);
if (setorMadrasahInputs.length) disableInputs(setorMadrasahInputs);
if (spmbInputs.length) disableInputs(spmbInputs);

const allTagihans = window.allTagihans || [];

function handleLembagaChange(lembagaId) {
  console.log("SIKMA: handleLembagaChange triggered with ID", lembagaId);
  const rowJenisTransaksi = document.getElementById('row_jenis_transaksi');
  if (!rowJenisTransaksi) return;
  
  // Hide all sections first
  sectionTagihan.classList.add('hidden');
  sectionPemasukan.classList.add('hidden');
  sectionPengeluaran.classList.add('hidden');
  sectionTabungan.classList.add('hidden');
  sectionInfak.classList.add('hidden');
  if (sectionSetorMadrasah) sectionSetorMadrasah.classList.add('hidden');
  if (sectionSpmb) sectionSpmb.classList.add('hidden');
  rowNominal.classList.add('hidden');
  
  disableInputs(tagihanInputs);
  disableInputs(pemasukanInputs);
  disableInputs(pengeluaranInputs);
  disableInputs(tabunganInputs);
  disableInputs(infakInputs);
  disableInputs(setorMadrasahInputs);
  disableInputs(spmbInputs);
  
  jenisTransaksiSelect.innerHTML = '<option value="" disabled selected>-- Pilih Jenis Transaksi --</option>';
  
  if (!lembagaId) {
    rowJenisTransaksi.classList.add('hidden');
    return;
  }
  
  const lembagaSelect = document.getElementById('lembagaId_global');
  const lembagaName = lembagaSelect ? lembagaSelect.options[lembagaSelect.selectedIndex].text : '';
  const isMadrasah = lembagaName.toLowerCase().includes('madrasah');

  // Filter tagihans for selected lembaga
  const filteredTagihans = allTagihans.filter(t => t.lembagaId == lembagaId);
  
  if (filteredTagihans.length > 0 && !isMadrasah) {
    const optGroupTagihan = document.createElement('optgroup');
    optGroupTagihan.label = "Pembayaran Tagihan Santri";
    const option = document.createElement('option');
    option.value = 'pembayaran_tagihan';
    option.textContent = 'Pembayaran Tagihan Santri (SPP, dll)';
    optGroupTagihan.appendChild(option);
    jenisTransaksiSelect.appendChild(optGroupTagihan);
  }

  // Tambahan SPMB options (hanya di Madrasah Pusat dan JIKA SPMB sudah tutup buku)
  if (isMadrasah && isSpmbTutupBuku) {
    const optGroupSpmb = document.createElement('optgroup');
    optGroupSpmb.label = "Pembayaran Pendaftaran SPMB";
    
    const optBaru = document.createElement('option');
    optBaru.value = 'pembayaran_daftar_baru_spmb';
    optBaru.textContent = 'Pembayaran Daftar Baru (SPMB)';
    optGroupSpmb.appendChild(optBaru);
    
    const optUlang = document.createElement('option');
    optUlang.value = 'pembayaran_daftar_ulang_spmb';
    optUlang.textContent = 'Pembayaran Daftar Ulang (SPMB)';
    optGroupSpmb.appendChild(optUlang);
    
    jenisTransaksiSelect.appendChild(optGroupSpmb);
  }

  const optGroupUmum = document.createElement('optgroup');
  optGroupUmum.label = "Transaksi Umum";
  
  let optionsHtml = `
    <option value="pemasukan_lain">Pemasukan (Selain Biaya Santri)</option>
    <option value="pengeluaran">Pengeluaran</option>
  `;

  if (isMadrasah) {
    optionsHtml += `
    <option value="infak_harian">Infak Harian</option>
    `;
  } else {
    optionsHtml += `
    <option value="setor_madrasah">Setor Uang ke Madrasah</option>
    <option value="tabungan_setor">Setor Tabungan</option>
    <option value="tabungan_tarik">Tarik Tabungan</option>
    `;
  }
  
  optGroupUmum.innerHTML = optionsHtml;
  jenisTransaksiSelect.appendChild(optGroupUmum);
  
  rowJenisTransaksi.classList.remove('hidden');
}

function handleJenisTransaksiChange(value) {
  try {
    console.log("SIKMA: handleJenisTransaksiChange triggered with value:", value);
    console.log("SIKMA: sectionTabungan element is:", sectionTabungan);
    console.log("SIKMA: rowNominal element is:", rowNominal);
    console.log("SIKMA: globalNominalWrapper element is:", document.getElementById('global_nominal_wrapper'));

    if (sectionTagihan) sectionTagihan.classList.add('hidden');
    if (sectionPemasukan) sectionPemasukan.classList.add('hidden');
    if (sectionPengeluaran) sectionPengeluaran.classList.add('hidden');
    if (sectionTabungan) sectionTabungan.classList.add('hidden');
    if (sectionInfak) sectionInfak.classList.add('hidden');
    if (sectionSetorMadrasah) sectionSetorMadrasah.classList.add('hidden');
    if (sectionSpmb) sectionSpmb.classList.add('hidden');
    if (rowNominal) rowNominal.classList.add('hidden');

    disableInputs(tagihanInputs);
    disableInputs(pemasukanInputs);
    disableInputs(pengeluaranInputs);
    disableInputs(tabunganInputs);
    disableInputs(infakInputs);
    disableInputs(setorMadrasahInputs);
    disableInputs(spmbInputs);

    if (!value) return;

    if (rowNominal) rowNominal.classList.remove('hidden');
    const selectedLembagaId = document.getElementById('lembagaId_global').value;
    console.log("SIKMA: selectedLembagaId is:", selectedLembagaId);

  if (value === 'pembayaran_tagihan') {
    sectionTagihan.classList.remove('hidden');
    enableInputs(tagihanInputs, ['kelasId_tagihan', 'santriId_tagihan']);
    
    // Hide global nominal, because we use custom tagihan nominal total
    const globalNominalWrapper = document.getElementById('global_nominal_wrapper');
    if (globalNominalWrapper) globalNominalWrapper.classList.add('hidden');
    
    // We still need the global nominal to be submitted for backend validation if necessary, 
    // but the actual nominals are in nominal_tagihan[]. We'll update the global nominal via JS.
    nominalInput.removeAttribute('required'); // Will be calculated dynamically
    nominalInput.disabled = false;
    nominalInput.value = '';

    // Reset tagihan container until a santri is selected
    const tagihanContainer = document.getElementById('tagihan_list_container');
    const tagihanTotal = document.getElementById('tagihan_total_container');
    if (tagihanContainer) {
      tagihanContainer.innerHTML = '<div class="text-center py-4 text-sm text-slate-400">-- Pilih Santri Terlebih Dahulu --</div>';
    }
    if (tagihanTotal) {
      tagihanTotal.classList.add('hidden');
      document.getElementById('tagihan_total_display').textContent = 'Rp 0';
    }

    // Load Kelas for this Lembaga
    loadKelasForTagihan(selectedLembagaId);

  } else if (value === 'pemasukan_lain') {
    sectionPemasukan.classList.remove('hidden');
    enableInputs(pemasukanInputs, ['uraianPemasukan', 'diterimaDari', 'pemberi', 'metode_pemasukan']);
    nominalInput.value = '';
    const globalNominalWrapper = document.getElementById('global_nominal_wrapper');
    if (globalNominalWrapper) globalNominalWrapper.classList.remove('hidden');
    nominalInput.setAttribute('required', 'true');
    nominalInput.disabled = false;

  } else if (value === 'pengeluaran') {
    sectionPengeluaran.classList.remove('hidden');
    enableInputs(pengeluaranInputs, ['uraianPengeluaran', 'dibayarkanKepada', 'metode_pengeluaran']);
    nominalInput.value = '';
    const globalNominalWrapper = document.getElementById('global_nominal_wrapper');
    if (globalNominalWrapper) globalNominalWrapper.classList.remove('hidden');
    nominalInput.setAttribute('required', 'true');
    nominalInput.disabled = false;

  } else if (value === 'setor_madrasah') {
    if (sectionSetorMadrasah) sectionSetorMadrasah.classList.remove('hidden');
    enableInputs(setorMadrasahInputs, ['uraian_setoran', 'metode_setoran']);
    nominalInput.value = '';
    const globalNominalWrapper = document.getElementById('global_nominal_wrapper');
    if (globalNominalWrapper) globalNominalWrapper.classList.remove('hidden');
    nominalInput.setAttribute('required', 'true');
    nominalInput.disabled = false;

  } else if (value === 'tabungan_setor' || value === 'tabungan_tarik') {
    sectionTabungan.classList.remove('hidden');
    // santriId_tabungan no longer needs to be enabled here since it's dynamic
    enableInputs(tabunganInputs, ['kelasId_tabungan']);
    nominalInput.value = '';
    
    // Hide global nominal input for Tabungan
    const globalNominalWrapper = document.getElementById('global_nominal_wrapper');
    if (globalNominalWrapper) globalNominalWrapper.classList.add('hidden');
    nominalInput.removeAttribute('required');
    nominalInput.disabled = true;

    loadKelasForTabungan(selectedLembagaId);

  } else if (value === 'pembayaran_daftar_baru_spmb' || value === 'pembayaran_daftar_ulang_spmb') {
    if (sectionSpmb) sectionSpmb.classList.remove('hidden');
    enableInputs(spmbInputs, ['santriId_spmb', 'metode_spmb']);
    nominalInput.value = '';
    const globalNominalWrapper = document.getElementById('global_nominal_wrapper');
    if (globalNominalWrapper) globalNominalWrapper.classList.remove('hidden');
    nominalInput.setAttribute('required', 'true');
    nominalInput.disabled = false;
    
    // reset spmb detail
    const spmbDetailContainer = document.getElementById('spmb_detail_container');
    if (spmbDetailContainer) spmbDetailContainer.innerHTML = '-- Pilih Santri Terlebih Dahulu --';
    
    loadSantriSpmb(selectedLembagaId, value === 'pembayaran_daftar_ulang_spmb');

  } else if (value === 'infak_harian') {
    sectionInfak.classList.remove('hidden');
    enableInputs(infakInputs);
    nominalInput.value = '';
    const globalNominalWrapper = document.getElementById('global_nominal_wrapper');
    if (globalNominalWrapper) globalNominalWrapper.classList.remove('hidden');
    nominalInput.setAttribute('required', 'true');
    nominalInput.disabled = false;
  }
  } catch (err) {
    console.error("SIKMA Error in handleJenisTransaksiChange:", err);
  }
}

async function loadKelasForTagihan(lembagaId) {
  const kelasSelect = document.getElementById('kelasId_tagihan');
  const santriSelect = document.getElementById('santriId_tagihan');
  if (!kelasSelect || !santriSelect) return;
  
  kelasSelect.innerHTML = '<option value="">Memuat kelas...</option>';
  santriSelect.innerHTML = '<option value="">-- Pilih Kelas Terlebih Dahulu --</option>';
  santriSelect.disabled = true;

  try {
    const res = await fetch(`/api/kelas/${lembagaId}?hasSantri=true`);
    const kelasList = await res.json();

    let html = '<option value="">-- Pilih Kelas --</option>';
    if (kelasList.length === 0) {
      html = '<option value="">Tidak ada kelas di lembaga ini</option>';
    } else {
      kelasList.forEach(k => {
        html += `<option value="${k.id}">${k.nama}</option>`;
      });
    }
    kelasSelect.innerHTML = html;
  } catch (err) {
    console.error(err);
    kelasSelect.innerHTML = '<option value="">Gagal memuat kelas</option>';
  }
}

async function handleKelasChange(kelasId) {
  const santriSelect = document.getElementById('santriId_tagihan');
  if (!santriSelect) return;

  if (!kelasId) {
    santriSelect.innerHTML = '<option value="">-- Pilih Kelas Terlebih Dahulu --</option>';
    santriSelect.disabled = true;
    return;
  }

  santriSelect.innerHTML = '<option value="">Memuat santri...</option>';
  santriSelect.disabled = false;

  try {
    const res = await fetch(`/api/santri/${kelasId}`);
    const santriList = await res.json();

    let html = '<option value="">-- Pilih Santri --</option>';
    if (santriList.length === 0) {
      html = '<option value="">Tidak ada santri di kelas ini</option>';
    } else {
      santriList.forEach(s => {
        html += `<option value="${s.id}">${s.nama}</option>`;
      });
    }
    santriSelect.innerHTML = html;
    
    const tagihanContainer = document.getElementById('tagihan_list_container');
    const tagihanTotal = document.getElementById('tagihan_total_container');
    if (tagihanContainer) {
      tagihanContainer.innerHTML = '<div class="text-center py-4 text-sm text-slate-400">-- Pilih Santri Terlebih Dahulu --</div>';
      document.getElementById('nominal').value = '';
    }
    if (tagihanTotal) {
      tagihanTotal.classList.add('hidden');
      document.getElementById('tagihan_total_display').textContent = 'Rp 0';
    }
  } catch (err) {
    console.error(err);
    santriSelect.innerHTML = '<option value="">Gagal memuat santri</option>';
  }
}

window.handleSantriChange = async function(santriId) {
  const tagihanContainer = document.getElementById('tagihan_list_container');
  const tagihanTotal = document.getElementById('tagihan_total_container');
  if (!tagihanContainer) return;

  if (!santriId) {
    tagihanContainer.innerHTML = '<div class="text-center py-4 text-sm text-slate-400">-- Pilih Santri Terlebih Dahulu --</div>';
    document.getElementById('nominal').value = '';
    if (tagihanTotal) tagihanTotal.classList.add('hidden');
    return;
  }

  tagihanContainer.innerHTML = '<div class="text-center py-4 text-sm text-indigo-500 animate-pulse font-medium"><i class="bi bi-arrow-repeat animate-spin mr-1.5"></i> Memuat Daftar Tagihan...</div>';
  document.getElementById('nominal').value = '';
  if (tagihanTotal) {
    tagihanTotal.classList.add('hidden');
    document.getElementById('tagihan_total_display').textContent = 'Rp 0';
  }

  try {
    const lembagaId = document.getElementById('lembagaId_global').value;
    const res = await fetch(`/api/tagihan/unpaid/${lembagaId}/${santriId}`);
    const unpaidTagihans = await res.json();

    if (unpaidTagihans.length === 0) {
      tagihanContainer.innerHTML = `
        <div class="text-center py-5 px-4 bg-emerald-50/70 border border-emerald-100 rounded-xl space-y-3">
          <div class="text-sm text-emerald-700 font-bold flex items-center justify-center gap-1.5">
            <i class="bi bi-check-circle-fill text-emerald-500"></i> Semua Tagihan Santri Ini Sudah Lunas! 🎉
          </div>
          <p class="text-xs text-slate-500">Ada tagihan tertinggal (seperti SPP bulan lalu) atau tagihan khusus yang perlu ditambahkan?</p>
          <button type="button" onclick="openModalTambahTagihan()" class="inline-flex items-center gap-1.5 px-3.5 py-1.5 bg-white hover:bg-indigo-50 text-indigo-600 border border-indigo-200 rounded-lg text-xs font-bold transition shadow-2xs">
            <i class="bi bi-plus-circle-fill text-indigo-500"></i> + Tambah Tagihan Manual
          </button>
        </div>
      `;
      return;
    }

    let html = `
      <div class="mb-3 pb-3 border-b border-slate-100 flex flex-wrap justify-between items-center gap-2">
        <div class="flex items-center gap-2">
          <span class="text-xs font-bold text-slate-600 uppercase tracking-wider">Daftar Tagihan Belum Lunas</span>
          <span class="px-2 py-0.5 text-[11px] font-bold bg-slate-100 text-slate-600 rounded-full">${unpaidTagihans.length} Tagihan</span>
        </div>
        <div class="flex items-center gap-3">
          <button type="button" onclick="openModalTambahTagihan()" class="inline-flex items-center gap-1.5 px-3 py-1 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 rounded-lg text-xs font-bold transition border border-indigo-200/80 shadow-2xs">
            <i class="bi bi-plus-circle-fill text-indigo-600"></i> Tambah Tagihan
          </button>
          <label class="flex items-center gap-2 cursor-pointer text-xs font-bold text-indigo-600 hover:text-indigo-800 transition select-none">
            <input type="checkbox" id="selectAllTagihan" class="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500">
            Pilih Semua
          </label>
        </div>
      </div>
      <div class="space-y-3">
    `;

    unpaidTagihans.forEach((t, index) => {
      const sisa = Math.floor(t.sisa);
      const isCicil = t.terbayar > 0;
      const sisaText = isCicil ? `(Sisa Rp ${Number(sisa).toLocaleString('id-ID')})` : `(Rp ${Number(sisa).toLocaleString('id-ID')})`;
      const badgeHTML = isCicil ? `<span class="px-2 py-0.5 bg-amber-100 text-amber-700 text-[10px] font-bold rounded uppercase">Mencicil</span>` : '';
      const khususBadgeHTML = t.isKhususSantri ? `<span class="px-2 py-0.5 bg-purple-100 text-purple-700 text-[10px] font-bold rounded">Khusus Santri</span>` : '';

      html += `
        <div class="flex flex-col sm:flex-row sm:items-center gap-3 p-3 bg-slate-50 hover:bg-slate-100/80 border border-slate-200/80 rounded-xl transition duration-150">
          <label class="flex items-start sm:items-center gap-3 cursor-pointer flex-1">
            <input type="checkbox" name="tagihanId_tagihan[]" value="${t.id}" class="tagihan-checkbox mt-1 sm:mt-0 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 w-5 h-5 transition">
            <div class="flex flex-col">
              <div class="flex items-center gap-2 flex-wrap">
                <span class="text-sm font-bold text-slate-800">${t.nama}</span>
                ${badgeHTML}
                ${khususBadgeHTML}
              </div>
              <span class="text-xs font-semibold text-slate-500">${sisaText}</span>
            </div>
          </label>
          <div class="flex items-center gap-2 w-full sm:w-auto">
            <div class="w-full sm:w-36 flex items-center gap-1.5 bg-white border border-slate-200 rounded-lg px-2.5 py-1">
              <span class="text-xs font-bold text-slate-400">Rp</span>
              <input type="number" name="nominal_tagihan[]" value="${sisa}" min="1" max="${sisa}" class="tagihan-nominal-input w-full text-sm font-semibold text-slate-700 bg-transparent outline-none" disabled>
            </div>
            <button type="button" class="btn-hapus-tagihan p-2 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition" data-id="${t.id}" data-nama="${t.nama}" title="Hapus / Kecualikan tagihan ini untuk santri ini (Human Error / Beasiswa)">
              <i class="bi bi-trash3 text-base"></i>
            </button>
          </div>
        </div>
      `;
    });
    
    html += `</div>`;
    tagihanContainer.innerHTML = html;
    
    if (tagihanTotal) tagihanTotal.classList.remove('hidden');
    
    attachTagihanListeners();

    // Pasang listener untuk tombol hapus tagihan per baris
    document.querySelectorAll('.btn-hapus-tagihan').forEach(btn => {
      btn.addEventListener('click', function(e) {
        e.preventDefault();
        e.stopPropagation();
        const tagihanId = this.getAttribute('data-id');
        const tagihanNama = this.getAttribute('data-nama');
        hapusTagihanSantri(tagihanId, tagihanNama);
      });
    });

  } catch (err) {
    console.error(err);
    tagihanContainer.innerHTML = '<div class="text-center py-4 text-sm text-rose-500 bg-rose-50 rounded-lg">Gagal memuat tagihan.</div>';
  }
};

window.openModalTambahTagihan = async function() {
  const santriSelect = document.getElementById('santriId_tagihan');
  const kelasSelect = document.getElementById('kelasId_tagihan');
  const lembagaId = document.getElementById('lembagaId_global')?.value;
  
  if (!santriSelect || !santriSelect.value || !lembagaId) {
    alert('Silakan pilih Kelas dan Nama Santri terlebih dahulu!');
    return;
  }

  const santriId = santriSelect.value;
  const santriNama = santriSelect.options[santriSelect.selectedIndex].text;
  const kelasNama = kelasSelect && kelasSelect.selectedIndex >= 0 ? kelasSelect.options[kelasSelect.selectedIndex].text : '';

  const elNama = document.getElementById('modal_santri_nama');
  const elKelas = document.getElementById('modal_santri_kelas');
  if (elNama) elNama.textContent = santriNama;
  if (elKelas) elKelas.textContent = kelasNama;

  // Reset form inputs
  const form = document.getElementById('form_tambah_tagihan_manual');
  if (form) form.reset();

  const optgroupExcluded = document.getElementById('optgroup_excluded');
  const optgroupSpp = document.getElementById('optgroup_spp');

  if (optgroupExcluded) optgroupExcluded.innerHTML = '<option disabled>Memuat tagihan...</option>';
  if (optgroupSpp) optgroupSpp.innerHTML = '<option disabled>Memuat template SPP...</option>';

  const modal = document.getElementById('modal_tambah_tagihan');
  if (modal) modal.classList.remove('hidden');

  try {
    const res = await fetch(`/api/tagihan/modal-options/${lembagaId}/${santriId}`);
    const data = await res.json();

    if (data.success) {
      // 1. Tagihan yang pernah dihapus / dikecualikan untuk santri ini
      if (optgroupExcluded) {
        if (data.excludedTagihans && data.excludedTagihans.length > 0) {
          let html = '';
          data.excludedTagihans.forEach(t => {
            html += `<option value="${t.nama}" data-nominal="${t.nominal}">🔄 ${t.nama} (Pulihkan Kembali - Rp ${Number(t.nominal).toLocaleString('id-ID')})</option>`;
          });
          optgroupExcluded.innerHTML = html;
        } else {
          optgroupExcluded.innerHTML = '<option disabled>Tidak ada tagihan yang sedang dihapus</option>';
        }
      }

      // 2. Template SPP 1 Tahun Ajaran (Juli s/d Juni)
      if (optgroupSpp && data.sppTemplates) {
        let sppHtml = '';
        data.sppTemplates.forEach(t => {
          sppHtml += `<option value="${t.nama}" data-nominal="${t.nominal}">${t.nama} (Rp ${Number(t.nominal).toLocaleString('id-ID')})</option>`;
        });
        optgroupSpp.innerHTML = sppHtml;
      }
    }
  } catch (err) {
    console.error('Gagal memuat template tagihan modal:', err);
  }
};

window.closeModalTambahTagihan = function() {
  const modal = document.getElementById('modal_tambah_tagihan');
  if (modal) modal.classList.add('hidden');
};

window.handlePresetSelect = function(selectElem) {
  const selectedOption = selectElem.options[selectElem.selectedIndex];
  if (!selectedOption || !selectedOption.value) return;

  const nama = selectedOption.value;
  const nominal = selectedOption.getAttribute('data-nominal') || '';

  const inputNama = document.getElementById('modal_input_nama_tagihan');
  const inputNominal = document.getElementById('modal_input_nominal_tagihan');

  if (inputNama) inputNama.value = nama;
  if (inputNominal && nominal) inputNominal.value = nominal;
};

window.submitTambahTagihanManual = async function(e) {
  e.preventDefault();
  const santriId = document.getElementById('santriId_tagihan').value;
  const lembagaId = document.getElementById('lembagaId_global').value;
  const nama = document.getElementById('modal_input_nama_tagihan').value;
  const nominal = document.getElementById('modal_input_nominal_tagihan').value;
  const keterangan = document.getElementById('modal_input_keterangan').value;
  const scopeEl = document.querySelector('input[name="modal_scope"]:checked');
  const scope = scopeEl ? scopeEl.value : 'santri';

  if (!nama || !nominal) {
    alert('Nama tagihan dan nominal wajib diisi!');
    return;
  }

  const btnSubmit = document.getElementById('modal_btn_submit');
  const originalHtml = btnSubmit.innerHTML;
  btnSubmit.disabled = true;
  btnSubmit.innerHTML = '<i class="bi bi-arrow-repeat animate-spin text-sm"></i> Menyimpan...';

  try {
    const res = await fetch('/api/tagihan/manual', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        nama,
        nominal,
        lembagaId,
        santriId,
        keterangan,
        scope
      })
    });

    const data = await res.json();
    if (data.success) {
      closeModalTambahTagihan();
      await handleSantriChange(santriId);
      alert(data.message || 'Tagihan berhasil ditambahkan!');
    } else {
      alert(data.message || 'Gagal menambahkan tagihan');
    }
  } catch (err) {
    console.error('Error submitTambahTagihanManual:', err);
    alert('Terjadi kesalahan koneksi saat menyimpan tagihan.');
  } finally {
    btnSubmit.disabled = false;
    btnSubmit.innerHTML = originalHtml;
  }
};

window.hapusTagihanSantri = async function(tagihanId, namaTagihan) {
  const santriSelect = document.getElementById('santriId_tagihan');
  const santriId = santriSelect ? santriSelect.value : null;
  const santriNama = santriSelect && santriSelect.selectedIndex >= 0 ? santriSelect.options[santriSelect.selectedIndex].text : 'santri';

  if (!santriId || !tagihanId) return;

  const konfirmasi = await window.customConfirm(`Apakah Anda yakin ingin menghapus / mengecualikan tagihan "${namaTagihan}" untuk santri ${santriNama}? (Misal karena human error atau pemutihan)|Ya, Hapus Tagihan|Hapus Tagihan Santri`);
  if (!konfirmasi) return;

  try {
    const res = await fetch('/api/tagihan/remove-santri', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        tagihanId,
        santriId,
        alasan: 'Dihapus manual oleh kasir di form pembayaran santri'
      })
    });

    const data = await res.json();
    if (data.success) {
      await handleSantriChange(santriId);
      alert(data.message || 'Tagihan berhasil dihapus dari daftar santri!');
    } else {
      alert(data.message || 'Gagal menghapus tagihan');
    }
  } catch (err) {
    console.error('Error hapusTagihanSantri:', err);
    alert('Terjadi kesalahan koneksi saat menghapus tagihan.');
  }
};

function attachTagihanListeners() {
  const selectAll = document.getElementById('selectAllTagihan');
  const checkboxes = document.querySelectorAll('.tagihan-checkbox');
  const nominalInputs = document.querySelectorAll('.tagihan-nominal-input');
  
  function calculateTotal() {
    let total = 0;
    checkboxes.forEach((cb, idx) => {
      const input = nominalInputs[idx];
      if (cb.checked) {
        total += Number(input.value) || 0;
      }
    });
    
    document.getElementById('tagihan_total_display').textContent = 'Rp ' + total.toLocaleString('id-ID');
    document.getElementById('nominal').value = total;
  }

  checkboxes.forEach((cb, idx) => {
    cb.addEventListener('change', function() {
      const input = nominalInputs[idx];
      input.disabled = !this.checked;
      
      // Update selectAll status
      const allChecked = Array.from(checkboxes).every(c => c.checked);
      const someChecked = Array.from(checkboxes).some(c => c.checked);
      selectAll.checked = allChecked;
      selectAll.indeterminate = someChecked && !allChecked;
      
      calculateTotal();
    });
  });

  nominalInputs.forEach(input => {
    input.addEventListener('input', calculateTotal);
  });

  selectAll.addEventListener('change', function() {
    const isChecked = this.checked;
    checkboxes.forEach((cb, idx) => {
      cb.checked = isChecked;
      nominalInputs[idx].disabled = !isChecked;
    });
    calculateTotal();
  });
}

// Remove old handleTagihanSelectChange
// window.handleTagihanSelectChange = function(selectElem) { ... }

async function loadKelasForTabungan(lembagaId) {
  const kelasSelect = document.getElementById('kelasId_tabungan');
  const santriList = document.getElementById('santri_list_tabungan');
  if (!kelasSelect || !santriList) return;
  
  kelasSelect.innerHTML = '<option value="">Memuat kelas...</option>';
  santriList.innerHTML = 'Pilih kelas terlebih dahulu untuk melihat daftar santri.';

  try {
    const res = await fetch(`/api/kelas/${lembagaId}?hasSantri=true`);
    const kelasData = await res.json();

    let html = '<option value="">-- Pilih Kelas --</option>';
    if (kelasData.length === 0) {
      html = '<option value="">Tidak ada kelas di lembaga ini</option>';
    } else {
      kelasData.forEach(k => {
        html += `<option value="${k.id}">${k.nama}</option>`;
      });
    }
    kelasSelect.innerHTML = html;
  } catch (err) {
    console.error(err);
    kelasSelect.innerHTML = '<option value="">Gagal memuat kelas</option>';
  }
}

async function handleKelasChangeTabungan(kelasId) {
  const santriList = document.getElementById('santri_list_tabungan');
  if (!santriList) return;

  if (!kelasId) {
    santriList.innerHTML = 'Pilih kelas terlebih dahulu untuk melihat daftar santri.';
    return;
  }

  santriList.innerHTML = '<div class="text-center py-4"><i class="bi bi-arrow-repeat animate-spin inline-block text-2xl text-indigo-500"></i><p class="mt-2 text-sm">Memuat daftar santri...</p></div>';

  try {
    const res = await fetch(`/api/santri/${kelasId}`);
    const data = await res.json();

    if (data.length === 0) {
      santriList.innerHTML = '<div class="text-amber-600 bg-amber-50 p-4 rounded-lg">Tidak ada data santri di kelas ini.</div>';
      return;
    }

    let html = `
      <div class="overflow-x-auto">
        <table class="w-full text-left border-collapse">
          <thead>
            <tr class="bg-slate-100 border-b border-slate-200 text-xs uppercase text-slate-600">
              <th class="p-3 font-semibold rounded-tl-lg">Nama Santri</th>
              <th class="p-3 font-semibold rounded-tr-lg" style="width: 250px;">Nominal (Rp)</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-slate-100">
    `;

    data.forEach(s => {
      html += `
        <tr class="hover:bg-slate-50 transition duration-150">
          <td class="p-3 align-middle font-medium text-slate-700">
            ${s.nama}
            <input type="hidden" name="santriId_tabungan[]" value="${s.id}">
          </td>
          <td class="p-2 align-middle">
            <input 
              type="number" 
              name="nominal_tabungan[]" 
              min="0"
              placeholder="0"
              class="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm shadow-sm focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 outline-none transition duration-150"
            >
          </td>
        </tr>
      `;
    });

    html += `
          </tbody>
        </table>
      </div>
      <p class="text-xs text-slate-400 mt-3"><i class="bi bi-info-circle mr-1"></i>Kosongkan nominal jika anak tidak menabung hari ini.</p>
    `;
    
    santriList.innerHTML = html;
  } catch (err) {
    console.error(err);
    santriList.innerHTML = '<div class="text-red-500 bg-red-50 p-4 rounded-lg">Gagal memuat data santri. Silakan coba lagi.</div>';
  }
}

// ================= SPMB LOGIC =================
window.spmbTunggakanData = [];

async function loadSantriSpmb(lembagaId, isDaftarUlang) {
  const santriSelect = document.getElementById('santriId_spmb');
  if (!santriSelect) return;

  santriSelect.innerHTML = '<option value="">Memuat data dari SPMB...</option>';
  santriSelect.disabled = true;
  
  const lembagaSelect = document.getElementById('lembagaId_global');
  const lembagaName = lembagaSelect ? lembagaSelect.options[lembagaSelect.selectedIndex].text : '';

  try {
    const res = await fetch(`/api/spmb/tunggakan`);
    const allData = await res.json();
    
    window.spmbTunggakanData = allData.filter(item => {
        return item.is_daftar_ulang === isDaftarUlang && item.sisa > 0;
    });

    let html = '<option value="">-- Pilih Santri --</option>';
    if (window.spmbTunggakanData.length === 0) {
      html = '<option value="">Tidak ada tunggakan santri SPMB</option>';
    } else {
      window.spmbTunggakanData.forEach((s, idx) => {
        html += `<option value="${idx}">${s.nama} [${s.lembaga}] (Sisa: Rp ${Number(s.sisa).toLocaleString('id-ID')})</option>`;
      });
    }
    santriSelect.innerHTML = html;
    santriSelect.disabled = false;
  } catch (err) {
    console.error(err);
    santriSelect.innerHTML = '<option value="">Gagal memuat data SPMB</option>';
  }
}

window.handleSantriSpmbChange = function(idx) {
  const detailContainer = document.getElementById('spmb_detail_container');
  const inputNama = document.getElementById('nama_spmb');
  const inputSatuan = document.getElementById('satuan_pendidikan_spmb');
  const inputIsDaftarUlang = document.getElementById('is_daftar_ulang_spmb');
  
  if (!detailContainer) return;

  if (idx === "") {
    detailContainer.innerHTML = '-- Pilih Santri Terlebih Dahulu --';
    document.getElementById('nominal').value = '';
    inputNama.disabled = true;
    inputSatuan.disabled = true;
    inputIsDaftarUlang.disabled = true;
    return;
  }

  const data = window.spmbTunggakanData[idx];
  if (!data) return;

  // Set hidden inputs to send to backend (pastikan atribut name selalu ada)
  inputNama.setAttribute('name', 'nama_spmb');
  inputNama.value = data.nama || '';
  inputNama.disabled = false;
  
  inputSatuan.setAttribute('name', 'satuan_pendidikan_spmb');
  inputSatuan.value = data.satuan_pendidikan_asli || data.lembaga || '';
  inputSatuan.disabled = false;
  
  inputIsDaftarUlang.setAttribute('name', 'is_daftar_ulang_spmb');
  inputIsDaftarUlang.value = data.is_daftar_ulang ? 'true' : 'false';
  inputIsDaftarUlang.disabled = false;
  
  document.getElementById('nominal').value = data.sisa;
  
  detailContainer.innerHTML = `
    <div class="flex flex-col gap-2">
      <div class="flex justify-between border-b border-slate-100 pb-2">
        <span class="font-bold text-slate-700">Jenis Tagihan</span>
        <span class="text-indigo-600 font-bold">${data.nama_tagihan}</span>
      </div>
      <div class="flex justify-between border-b border-slate-100 pb-2">
        <span class="font-bold text-slate-700">Total Tagihan</span>
        <span class="text-slate-600">Rp ${Number(data.total).toLocaleString('id-ID')}</span>
      </div>
      <div class="flex justify-between border-b border-slate-100 pb-2">
        <span class="font-bold text-slate-700">Sudah Dibayar</span>
        <span class="text-emerald-600">Rp ${Number(data.dibayar).toLocaleString('id-ID')}</span>
      </div>
      <div class="flex justify-between pt-1">
        <span class="font-black text-slate-800">Sisa Tunggakan</span>
        <span class="text-rose-600 font-black text-lg">Rp ${Number(data.sisa).toLocaleString('id-ID')}</span>
      </div>
    </div>
  `;
}

// =====================================================================
// Konfirmasi sinkron Pemasukan / Pengeluaran ke Tabel SIKMA di web SPMB
// (Pembayaran Daftar Baru / Daftar Ulang SPMB tetap otomatis tersinkron)
// =====================================================================
(function setupSyncSpmbConfirm() {
  const form = document.getElementById('transactionForm');
  if (!form) return;

  // Pastikan hidden input selalu ada (tidak bergantung pada view yang mungkin masih ter-cache)
  let syncInput = document.getElementById('sync_spmb');
  if (!syncInput) {
    syncInput = document.createElement('input');
    syncInput.type = 'hidden';
    syncInput.name = 'sync_spmb';
    syncInput.id = 'sync_spmb';
    syncInput.value = 'false';
    form.appendChild(syncInput);
  }

  let syncDecided = false;

  form.addEventListener('submit', function (e) {
    const jenisEl = document.getElementById('jenisTransaksi');
    const jenis = jenisEl ? jenisEl.value : '';
    console.log('SIKMA: submit transaksi, jenis =', jenis);

    // Pastikan hidden inputs SPMB selalu terisi sebelum submit (tanpa menimpa nominal cicilan yang diinput admin)
    if (jenis === 'pembayaran_daftar_baru_spmb' || jenis === 'pembayaran_daftar_ulang_spmb') {
      syncInput.value = 'false';
      const santriSelect = document.getElementById('santriId_spmb');
      const idx = santriSelect ? santriSelect.value : '';
      const inputNama = document.getElementById('nama_spmb');
      const inputSatuan = document.getElementById('satuan_pendidikan_spmb');
      const inputIsDU = document.getElementById('is_daftar_ulang_spmb');

      if (idx !== '' && window.spmbTunggakanData && window.spmbTunggakanData[idx]) {
        const data = window.spmbTunggakanData[idx];
        if (inputNama) {
          inputNama.setAttribute('name', 'nama_spmb');
          inputNama.value = data.nama || '';
          inputNama.disabled = false;
        }
        if (inputSatuan) {
          inputSatuan.setAttribute('name', 'satuan_pendidikan_spmb');
          inputSatuan.value = data.satuan_pendidikan_asli || data.lembaga || '';
          inputSatuan.disabled = false;
        }
        if (inputIsDU) {
          inputIsDU.setAttribute('name', 'is_daftar_ulang_spmb');
          inputIsDU.value = data.is_daftar_ulang ? 'true' : 'false';
          inputIsDU.disabled = false;
        }
      }

      const namaVal = inputNama ? inputNama.value : '';
      const satuanVal = inputSatuan ? inputSatuan.value : '';
      if (!namaVal || !satuanVal) {
        e.preventDefault();
        if (typeof window.alert === 'function') {
          window.alert('Silakan pilih Nama Santri SPMB terlebih dahulu sebelum menyimpan.');
        }
        return;
      }
      return; // Daftar Baru / Daftar Ulang SPMB: otomatis tersinkron ke SPMB tanpa konfirmasi
    }

    if (jenis !== 'pemasukan_lain' && jenis !== 'pengeluaran') {
      syncInput.value = 'false';
      return;
    }

    if (syncDecided) return; // sudah dipilih, biarkan submit berjalan

    e.preventDefault();
    e.stopImmediatePropagation();

    const label = jenis === 'pemasukan_lain' ? 'Pemasukan' : 'Pengeluaran';
    const message = `Apakah transaksi ${label} ini juga ingin dicatat di "Tabel SIKMA" pada Laporan web SPMB? Pilih "Tidak" jika cukup disimpan di SIKMA saja.|Ya, Catat di SPMB|Sinkron ke Web SPMB`;

    const finish = (ok) => {
      syncInput.value = ok ? 'true' : 'false';
      syncDecided = true;
      HTMLFormElement.prototype.submit.call(form);
    };

    if (typeof showCustomConfirm === 'function') {
      showCustomConfirm(message, () => finish(true), 'Ya, Catat di SPMB', () => finish(false));
      // Ganti label tombol batal menjadi "Tidak" untuk konfirmasi ini
      const cancelBtn = document.getElementById('custom-confirm-cancel');
      if (cancelBtn) {
        const oldText = cancelBtn.textContent;
        cancelBtn.textContent = 'Tidak, SIKMA Saja';
        const restore = () => { cancelBtn.textContent = oldText; };
        setTimeout(() => {
          const modal = document.getElementById('custom-confirm-modal');
          if (!modal) return;
          const obs = new MutationObserver(() => {
            if (modal.classList.contains('hidden')) { restore(); obs.disconnect(); }
          });
          obs.observe(modal, { attributes: true, attributeFilter: ['class'] });
        }, 0);
      }
    } else {
      finish(window.confirm(message.split('|')[0]));
    }
  }, true);
})();
