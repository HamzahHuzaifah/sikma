const { Op, fn, col } = require('sequelize');
const { Lembaga, Tagihan, Santri, Transaksi, TagihanSantriExclusion } = require('../models');
const { catatLog } = require('../utils/logger');
const autoBilling = require('../utils/autoBilling');

module.exports = {
  // Render Halaman Kelola Tagihan
  getTagihanPage: async (req, res) => {
    try {
      const lembagas = await Lembaga.findAll();
      
      // Pagination & Search parameters
      const limit = 10;
      const page = parseInt(req.query.page) || 1;
      const offset = (page - 1) * limit;
      const search = req.query.search || '';

      const whereClause = {};
      if (search) {
        whereClause.nama = {
          [Op.like]: `%${search}%`
        };
      }

      // Dynamic Table Header Filters (Spreadsheet-like)
      const order = [];
      Object.keys(req.query).forEach(key => {
        const val = req.query[key];
        if (!val) return;

        if (key.startsWith('filter_')) {
          const col = key.replace('filter_', '');
          if (col === 'lembaga') {
            whereClause['$lembaga.nama$'] = { [Op.in]: val.split(',') };
          }
        } else if (key.startsWith('search_')) {
          const col = key.replace('search_', '');
          if (col === 'nama' || col === 'nominal') {
            whereClause[col] = { [Op.like]: `%${val}%` };
          } else if (col === 'lembaga') {
            whereClause['$lembaga.nama$'] = { [Op.like]: `%${val}%` };
          }
        } else if (key.startsWith('sort_')) {
          const col = key.replace('sort_', '');
          const direction = val.toUpperCase();
          if (direction === 'ASC' || direction === 'DESC') {
            if (col === 'nama' || col === 'nominal') {
              order.push([col, direction]);
            } else if (col === 'lembaga') {
              order.push([{ model: Lembaga, as: 'lembaga' }, 'nama', direction]);
            }
          }
        }
      });

      if (order.length === 0) {
        order.push(['createdAt', 'DESC']);
      }

      const rawTagihans = await Tagihan.findAll({
        where: whereClause,
        include: [
          { model: Lembaga, as: 'lembaga' },
          { model: Santri, as: 'santri', attributes: ['id', 'nama'] }
        ],
        order: order,
        subQuery: false
      });

      // Kalkulasi Progress Lunas secara dinamis
      const tagihans = await Promise.all(rawTagihans.map(async (t) => {
        const plainT = t.get({ plain: true });
        
        // Hitung total santri di lembaga ini
        const totalSantri = await Santri.count({ where: { lembagaId: t.lembagaId } });
        
        if (totalSantri === 0) {
          plainT.isLunas100 = false;
          plainT.lunasProgress = '0/0';
          return plainT;
        }

        // Hitung total transaksi per santri untuk tagihan ini
        const transaksiSums = await Transaksi.findAll({
          where: { tagihanId: t.id },
          attributes: ['santriId', [fn('SUM', col('nominal')), 'totalPaid']],
          group: ['santriId'],
          raw: true
        });

        // Hitung berapa santri yang bayarnya >= nominal tagihan
        const lunasCount = transaksiSums.filter(tx => parseFloat(tx.totalPaid) >= t.nominal).length;
        
        plainT.isLunas100 = (lunasCount >= totalSantri);
        plainT.lunasProgress = `${lunasCount}/${totalSantri}`;
        return plainT;
      }));

      // Sort globally: Belum lunas first, Lunas at the bottom
      tagihans.sort((a, b) => {
        if (a.isLunas100 === b.isLunas100) return 0;
        return a.isLunas100 ? 1 : -1;
      });

      const totalItems = tagihans.length;
      const totalPages = Math.ceil(totalItems / limit);
      
      // Slice array for pagination
      const paginatedTagihans = tagihans.slice(offset, offset + limit);

      res.render('tagihan', {
        lembagas,
        tagihans: paginatedTagihans,
        currentPage: page,
        totalPages,
        totalItems,
        limit,
        search,
        queryParams: req.query,
        filterOptions: {
          lembaga: [...new Set(lembagas.map(l => l.nama))]
        },
        username: req.session.username,
        success: req.query.success || null,
        error: req.query.error || null
      });
    } catch (error) {
      console.error(error);
      res.status(500).send('Internal Server Error');
    }
  },

  // Simpan Tagihan baru
  postTagihan: async (req, res) => {
    const { nama, nominal, lembagaId, keterangan } = req.body;
    try {
      if (!nama || !nominal || !lembagaId) {
        return res.redirect('/admin/tagihan?error=Harap mengisi semua field wajib!');
      }

      await Tagihan.create({
        nama,
        nominal,
        lembagaId,
        keterangan: keterangan || ''
      });

      await catatLog(req.session.userId, 'INPUT', 'Data Tagihan', `Membuat tagihan baru: ${nama} (Rp ${nominal})`);

      res.redirect('/admin/tagihan?success=Tagihan baru berhasil dibuat!');
    } catch (error) {
      console.error(error);
      res.redirect('/admin/tagihan?error=Gagal membuat tagihan: ' + encodeURIComponent(error.message));
    }
  },

  // Hapus Tagihan
  deleteTagihan: async (req, res) => {
    const { id } = req.params;
    try {
      const tagihan = await Tagihan.findByPk(id);
      if (!tagihan) {
        return res.redirect('/admin/tagihan?error=Tagihan tidak ditemukan!');
      }

      const nama = tagihan.nama;
      await tagihan.destroy();
      
      await catatLog(req.session.userId, 'HAPUS', 'Data Tagihan', `Menghapus tagihan: ${nama}`);
      
      res.redirect('/admin/tagihan?success=Tagihan berhasil dihapus!');
    } catch (error) {
      console.error(error);
      res.redirect('/admin/tagihan?error=Gagal menghapus tagihan: ' + encodeURIComponent(error.message));
    }
  },

  // API - Ambil daftar tagihan berdasarkan lembagaId
  apiGetTagihan: async (req, res) => {
    try {
      const { lembagaId } = req.params;
      const tagihans = await Tagihan.findAll({
        where: { lembagaId }
      });
      res.json(tagihans);
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  },

  // API - Ambil daftar tagihan yang BELUM DIBAYAR LUNAS oleh santri tertentu
  apiGetUnpaidTagihan: async (req, res) => {
    try {
      const { lembagaId, santriId } = req.params;

      // 1. Pastikan tagihan SPP dari awal tahun ajaran (Agustus) s/d bulan berjalan sudah dibuat
      await autoBilling.generateMonthlySPP();
      
      // 2. Ambil tagihan yang berlaku untuk lembaga ini:
      // Baik tagihan global (santriId NULL) maupun tagihan khusus santri ini (santriId = santriId)
      const tagihans = await Tagihan.findAll({
        where: {
          lembagaId,
          [Op.or]: [
            { santriId: null },
            { santriId: santriId }
          ]
        }
      });

      // 3. Ambil daftar pengecualian (exclusion) tagihan untuk santri ini
      const exclusions = await TagihanSantriExclusion.findAll({
        where: { santriId: parseInt(santriId, 10) },
        attributes: ['tagihanId']
      });
      const excludedTagihanIds = new Set(exclusions.map(e => e.tagihanId));

      // 4. Filter keluar tagihan yang sudah dikecualikan / dihapus untuk santri ini
      const activeTagihans = tagihans.filter(t => !excludedTagihanIds.has(t.id));
      
      const { Transaksi } = require('../models');
      const paidTransactions = await Transaksi.findAll({
        where: {
          santriId,
          jenis: 'Pemasukan',
          tagihanId: {
            [Op.ne]: null
          }
        },
        attributes: ['tagihanId', 'nominal']
      });

      // Calculate total terbayar for each tagihan
      const paidMap = {};
      paidTransactions.forEach(t => {
        if (!paidMap[t.tagihanId]) {
          paidMap[t.tagihanId] = 0;
        }
        paidMap[t.tagihanId] += Number(t.nominal);
      });

      // Filter only tagihans that have remaining balance (sisa > 0)
      const unpaidTagihans = activeTagihans.map(t => {
        const terbayar = paidMap[t.id] || 0;
        const sisa = Number(t.nominal) - terbayar;
        return {
          ...t.toJSON(),
          terbayar,
          sisa,
          isKhususSantri: Boolean(t.santriId)
        };
      }).filter(t => t.sisa > 0);
      
      res.json(unpaidTagihans);
    } catch (error) {
      console.error('Error apiGetUnpaidTagihan:', error);
      res.status(500).json({ error: error.message });
    }
  },

  // API - Tambah Tagihan Manual (bisa khusus santri atau seluruh lembaga)
  apiCreateManualTagihan: async (req, res) => {
    try {
      const { nama, nominal, lembagaId, santriId, keterangan, scope } = req.body;
      
      if (!nama || !nominal || !lembagaId) {
        return res.status(400).json({ success: false, message: 'Nama tagihan, nominal, dan lembaga wajib diisi!' });
      }

      const cleanNominal = parseFloat(nominal);
      if (isNaN(cleanNominal) || cleanNominal <= 0) {
        return res.status(400).json({ success: false, message: 'Nominal harus lebih dari 0!' });
      }

      const parsedSantriId = santriId ? parseInt(santriId, 10) : null;
      const targetSantriId = (scope === 'santri' && parsedSantriId) ? parsedSantriId : null;

      // 1. Cek apakah tagihan dengan nama ini adalah tagihan lembaga yang sebelumnya pernah dihapus/dikecualikan untuk santri ini
      if (parsedSantriId) {
        const existingGlobal = await Tagihan.findOne({
          where: {
            nama: nama.trim(),
            lembagaId: parseInt(lembagaId, 10),
            santriId: null
          }
        });

        if (existingGlobal) {
          const deletedExclusion = await TagihanSantriExclusion.destroy({
            where: {
              santriId: parsedSantriId,
              tagihanId: existingGlobal.id
            }
          });

          if (deletedExclusion > 0) {
            const s = await Santri.findByPk(parsedSantriId);
            const currentUserId = req.session ? req.session.userId : null;
            await catatLog(currentUserId, 'UPDATE', 'Tagihan Santri', `Memulihkan kembali tagihan "${nama}" untuk santri ${s ? s.nama : parsedSantriId}`);

            return res.json({
              success: true,
              message: `Tagihan "${nama}" berhasil dipulihkan kembali ke daftar tagihan santri!`,
              data: existingGlobal
            });
          }
        }
      }

      // 2. Jika bukan memulihkan tagihan yang dikecualikan, buat tagihan baru
      const newTagihan = await Tagihan.create({
        nama: nama.trim(),
        nominal: cleanNominal,
        lembagaId: parseInt(lembagaId, 10),
        santriId: targetSantriId,
        keterangan: keterangan ? keterangan.trim() : (targetSantriId ? 'Tagihan manual khusus santri' : 'Tagihan manual lembaga')
      });

      let targetDesc = 'Semua Santri di Lembaga';
      if (targetSantriId) {
        const s = await Santri.findByPk(targetSantriId);
        targetDesc = s ? `Santri: ${s.nama}` : `Santri ID ${targetSantriId}`;
      }

      const currentUserId = req.session ? req.session.userId : null;
      await catatLog(currentUserId, 'INPUT', 'Tagihan Manual', `Membuat tagihan manual "${nama}" (Rp ${cleanNominal.toLocaleString('id-ID')}) untuk ${targetDesc}`);

      return res.json({
        success: true,
        message: `Tagihan "${nama}" berhasil ditambahkan!`,
        data: newTagihan
      });
    } catch (error) {
      console.error('Error apiCreateManualTagihan:', error);
      return res.status(500).json({ success: false, message: 'Gagal membuat tagihan: ' + error.message });
    }
  },

  // API - Ambil opsi dan template tagihan untuk modal
  apiGetTagihanModalOptions: async (req, res) => {
    try {
      const { lembagaId, santriId } = req.params;

      // 1. Ambil tagihan global yang sedang dikecualikan/dihapus untuk santri ini
      const exclusions = await TagihanSantriExclusion.findAll({
        where: { santriId: parseInt(santriId, 10) },
        include: [{ model: Tagihan, as: 'tagihan', attributes: ['id', 'nama', 'nominal'] }]
      });

      const excludedTagihans = exclusions
        .map(e => e.tagihan)
        .filter(Boolean)
        .map(t => ({
          id: t.id,
          nama: t.nama,
          nominal: parseFloat(t.nominal),
          isRestore: true
        }));

      // 2. Dapatkan nominal referensi SPP untuk lembaga ini
      const previousSPP = await Tagihan.findOne({
        where: {
          nama: { [Op.like]: 'SPP%' },
          lembagaId: parseInt(lembagaId, 10),
          santriId: null
        },
        order: [['createdAt', 'DESC']]
      });
      const sppNominal = previousSPP ? parseFloat(previousSPP.nominal) : 150000;

      // 3. Generate template SPP untuk 1 tahun ajaran penuh (Juli s/d Juni)
      const now = new Date();
      const curYear = now.getFullYear();
      const curMonth = now.getMonth();
      const startYear = curMonth >= 6 ? curYear : curYear - 1;
      const nextYear = startYear + 1;

      const sppMonths = [
        { name: 'Juli', year: startYear },
        { name: 'Agustus', year: startYear },
        { name: 'September', year: startYear },
        { name: 'Oktober', year: startYear },
        { name: 'November', year: startYear },
        { name: 'Desember', year: startYear },
        { name: 'Januari', year: nextYear },
        { name: 'Februari', year: nextYear },
        { name: 'Maret', year: nextYear },
        { name: 'April', year: nextYear },
        { name: 'Mei', year: nextYear },
        { name: 'Juni', year: nextYear }
      ];

      const sppTemplates = sppMonths.map(m => ({
        nama: `SPP ${m.name} ${m.year}`,
        nominal: sppNominal
      }));

      return res.json({
        success: true,
        excludedTagihans,
        sppTemplates
      });
    } catch (error) {
      console.error('Error apiGetTagihanModalOptions:', error);
      return res.status(500).json({ success: false, error: error.message });
    }
  },

  // API - Hapus / Kecualikan Tagihan untuk Santri Tertentu
  apiRemoveTagihanSantri: async (req, res) => {
    try {
      const { tagihanId, santriId, alasan } = req.body;

      if (!tagihanId || !santriId) {
        return res.status(400).json({ success: false, message: 'Tagihan ID dan Santri ID wajib disertakan!' });
      }

      const parsedTagihanId = parseInt(tagihanId, 10);
      const parsedSantriId = parseInt(santriId, 10);

      const tagihan = await Tagihan.findByPk(parsedTagihanId);
      if (!tagihan) {
        return res.status(404).json({ success: false, message: 'Tagihan tidak ditemukan!' });
      }

      const santri = await Santri.findByPk(parsedSantriId);
      const namaSantri = santri ? santri.nama : `ID ${parsedSantriId}`;

      // Cek apakah santri ini sudah pernah membayar sebagian/lunas untuk tagihan ini
      const { Transaksi } = require('../models');
      const paidTx = await Transaksi.findOne({
        where: {
          santriId: parsedSantriId,
          tagihanId: parsedTagihanId
        }
      });

      if (paidTx) {
        return res.status(400).json({ 
          success: false, 
          message: `Tagihan ini tidak dapat dihapus karena santri ${namaSantri} sudah pernah melakukan pembayaran pada tagihan ini!` 
        });
      }

      const currentUserId = req.session ? req.session.userId : null;

      // Jika tagihan ini adalah tagihan khusus santri ini (santriId terisi)
      if (tagihan.santriId && tagihan.santriId === parsedSantriId) {
        await tagihan.destroy();
        await catatLog(currentUserId, 'HAPUS', 'Tagihan Santri', `Menghapus tagihan khusus "${tagihan.nama}" untuk santri ${namaSantri}`);
        return res.json({
          success: true,
          message: `Tagihan khusus "${tagihan.nama}" berhasil dihapus dari santri ${namaSantri}.`
        });
      }

      // Jika tagihan ini adalah tagihan global (santriId is null), buat pengecualian agar tidak ditagihkan ke santri ini
      await TagihanSantriExclusion.findOrCreate({
        where: {
          santriId: parsedSantriId,
          tagihanId: parsedTagihanId
        },
        defaults: {
          alasan: alasan ? alasan.trim() : 'Dihapus manual / pengecualian oleh kasir (Human Error / Beasiswa)'
        }
      });

      await catatLog(currentUserId, 'HAPUS', 'Pengecualian Tagihan', `Mengecualikan/menghapus tagihan "${tagihan.nama}" untuk santri ${namaSantri}. Alasan: ${alasan || 'Human Error / Pengecualian'}`);

      return res.json({
        success: true,
        message: `Tagihan "${tagihan.nama}" berhasil dihapus dari daftar tagihan belum lunas santri ${namaSantri}.`
      });

    } catch (error) {
      console.error('Error apiRemoveTagihanSantri:', error);
      return res.status(500).json({ success: false, message: 'Gagal menghapus tagihan: ' + error.message });
    }
  },

  getEditTagihan: async (req, res) => {
    try {
      const { id } = req.params;
      const tagihan = await Tagihan.findByPk(id, {
        include: [{ model: Lembaga, as: 'lembaga' }]
      });
      if (!tagihan) return res.status(404).send('Tagihan tidak ditemukan');

      const lembagas = await Lembaga.findAll();

      res.render('tagihan_edit', {
        tagihan,
        lembagas,
        username: req.session.username
      });
    } catch (error) {
      console.error(error);
      res.status(500).send('Internal Server Error');
    }
  },

  postEditTagihan: async (req, res) => {
    try {
      const { id } = req.params;
      const { nama, nominal, lembagaId, keterangan } = req.body;
      const tagihan = await Tagihan.findByPk(id);
      if (!tagihan) return res.status(404).send('Tagihan tidak ditemukan');

      await tagihan.update({
        nama,
        nominal,
        lembagaId,
        keterangan: keterangan || ''
      });

      await catatLog(req.session.userId, 'EDIT', 'Data Tagihan', `Mengubah tagihan: ${nama} (Rp ${nominal})`);

      res.redirect('/admin/tagihan?success=Aturan tagihan berhasil diperbarui!');
    } catch (error) {
      console.error(error);
      res.status(500).send('Internal Server Error');
    }
  }
};
