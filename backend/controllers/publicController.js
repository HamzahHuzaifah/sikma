const { Lembaga, Kelas, Santri, Tagihan, Transaksi, Tabungan, InfakHarian, TagihanSantriExclusion, Kategori, User, sequelize } = require('../models');
const { Op } = require('sequelize');

module.exports = {
  // 1. Halaman Utama (Landing Page Portal Walisantri)
  getLandingPage: async (req, res) => {
    try {
      const lembagas = await Lembaga.findAll({
        where: {
          nama: { [Op.in]: ['PAUDQu', 'TPQ', 'MDT'] }
        },
        order: [['id', 'ASC']]
      });

      const kelasList = await Kelas.findAll({
        include: [{ model: Lembaga, as: 'lembaga' }],
        order: [['nama', 'ASC']]
      });

      // Ringkasan Transparansi Infak Bulan Ini per Lembaga
      const now = new Date();
      const firstDayOfMonth = new Date(now.getFullYear(), now.getMonth(), 1).toISOString().split('T')[0];
      const lastDayOfMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0).toISOString().split('T')[0];

      const infakBulanIni = await InfakHarian.findAll({
        where: {
          tanggal: { [Op.between]: [firstDayOfMonth, lastDayOfMonth] }
        },
        attributes: ['lembagaId', [sequelize.fn('SUM', sequelize.col('nominal')), 'total_infak']],
        group: ['lembagaId']
      });

      const infakMap = {};
      let totalInfakSemua = 0;
      infakBulanIni.forEach(item => {
        const val = parseFloat(item.getDataValue('total_infak') || 0);
        infakMap[item.lembagaId] = val;
        totalInfakSemua += val;
      });

      const totalSantri = await Santri.count();

      // Cek apakah ada query verifikasi kwitansi langsung di landing page
      let receiptResult = null;
      let receiptQuery = (req.query.kwitansi || '').trim();

      if (receiptQuery) {
        // Cari di Transaksi, Tabungan, atau InfakHarian berdasarkan nomor_kwitansi
        const trx = await Transaksi.findOne({
          where: { nomor_kwitansi: receiptQuery },
          include: [
            { model: Lembaga, as: 'lembaga' },
            { model: Santri, as: 'santri' },
            { model: Kategori, as: 'kategori' },
            { model: Tagihan, as: 'tagihan' },
            { model: User, as: 'user' }
          ]
        });

        if (trx) {
          receiptResult = {
            found: true,
            jenisDokumen: `Transaksi (${trx.jenis})`,
            nomorKwitansi: trx.nomor_kwitansi,
            tanggal: trx.tanggal,
            nominal: parseFloat(trx.nominal),
            lembaga: trx.lembaga ? trx.lembaga.nama : '-',
            santri: trx.santri ? trx.santri.nama : (trx.namaPemberi || '-'),
            keterangan: trx.tagihan ? trx.tagihan.nama : (trx.kategori ? trx.kategori.nama : trx.keterangan || '-'),
            operator: trx.user ? trx.user.nama_lengkap : 'Admin SIKMA'
          };
        } else {
          const tab = await Tabungan.findOne({
            where: { nomor_kwitansi: receiptQuery },
            include: [
              { model: Lembaga, as: 'lembaga' },
              { model: Santri, as: 'santri' },
              { model: User, as: 'user' }
            ]
          });

          if (tab) {
            receiptResult = {
              found: true,
              jenisDokumen: `Tabungan Santri (${tab.tipe})`,
              nomorKwitansi: tab.nomor_kwitansi,
              tanggal: tab.tanggal,
              nominal: parseFloat(tab.nominal),
              lembaga: tab.lembaga ? tab.lembaga.nama : '-',
              santri: tab.santri ? tab.santri.nama : '-',
              keterangan: tab.keterangan || `Setoran / Penarikan Tabungan (${tab.tipe})`,
              operator: tab.user ? tab.user.nama_lengkap : 'Admin SIKMA'
            };
          } else {
            const inf = await InfakHarian.findOne({
              where: { nomor_kwitansi: receiptQuery },
              include: [
                { model: Lembaga, as: 'lembaga' },
                { model: User, as: 'user' }
              ]
            });

            if (inf) {
              receiptResult = {
                found: true,
                jenisDokumen: 'Infak Harian',
                nomorKwitansi: inf.nomor_kwitansi,
                tanggal: inf.tanggal,
                nominal: parseFloat(inf.nominal),
                lembaga: inf.lembaga ? inf.lembaga.nama : '-',
                santri: inf.namaPemberi || 'Jamaah / Santri',
                keterangan: inf.keterangan || 'Penerimaan Infak Harian',
                operator: inf.user ? inf.user.nama_lengkap : 'Admin SIKMA'
              };
            } else {
              receiptResult = {
                found: false,
                nomorKwitansi: receiptQuery
              };
            }
          }
        }
      }

      const namaBulanIni = now.toLocaleDateString('id-ID', { month: 'long', year: 'numeric' });

      res.render('public/index', {
        lembagas,
        kelasList,
        infakMap,
        totalInfakSemua,
        totalSantri,
        namaBulanIni,
        receiptQuery,
        receiptResult
      });
    } catch (error) {
      console.error('[Public Landing Error]', error);
      res.status(500).send('Terjadi kesalahan saat memuat portal utama SIKMA.');
    }
  },

  // 2. Halaman Cek Tagihan & Saldo Tabungan Mandiri Walisantri
  getCekTagihan: async (req, res) => {
    try {
      const lembagaId = req.query.lembagaId || '';
      const kelasId = req.query.kelasId || '';
      const namaSantri = (req.query.namaSantri || '').trim();
      const santriIdParam = req.query.santriId || '';

      const lembagas = await Lembaga.findAll({
        where: {
          nama: { [Op.in]: ['PAUDQu', 'TPQ', 'MDT'] }
        },
        order: [['id', 'ASC']]
      });

      const kelasList = await Kelas.findAll({
        order: [['nama', 'ASC']]
      });

      let matchedSantris = [];
      let selectedSantri = null;
      let rincianTagihan = [];
      let riwayatTabungan = [];
      let ringkasanTabungan = { totalSetor: 0, totalTarik: 0, saldoAkhir: 0 };
      let ringkasanTagihan = { totalTagihan: 0, totalDibayar: 0, totalTunggakan: 0, jumlahBelumLunas: 0 };

      // Jika walisantri memilih santri spesifik atau mencari nama
      if (santriIdParam) {
        selectedSantri = await Santri.findByPk(santriIdParam, {
          include: [
            { model: Lembaga, as: 'lembaga' },
            { model: Kelas, as: 'kelas' }
          ]
        });
      } else if (namaSantri.length >= 2) {
        const whereClause = {
          nama: { [Op.like]: `%${namaSantri}%` }
        };
        if (lembagaId) whereClause.lembagaId = lembagaId;
        if (kelasId) whereClause.kelasId = kelasId;

        matchedSantris = await Santri.findAll({
          where: whereClause,
          include: [
            { model: Lembaga, as: 'lembaga' },
            { model: Kelas, as: 'kelas' }
          ],
          order: [['nama', 'ASC']],
          limit: 25
        });

        // Jika hasil pencarian tepat 1 santri, langsung buka detailnya
        if (matchedSantris.length === 1) {
          selectedSantri = matchedSantris[0];
        }
      }

      // Jika sudah ada 1 santri terpilih, hitung seluruh tagihan & tabungannya
      if (selectedSantri) {
        const exclusions = await TagihanSantriExclusion.findAll({
          where: { santriId: selectedSantri.id }
        });
        const excludedIds = new Set(exclusions.map(e => e.tagihanId));

        const tagihans = await Tagihan.findAll({
          where: {
            lembagaId: selectedSantri.lembagaId,
            [Op.or]: [
              { santriId: null },
              { santriId: selectedSantri.id }
            ]
          },
          order: [['id', 'DESC']]
        });

        const transaksis = await Transaksi.findAll({
          where: {
            santriId: selectedSantri.id,
            jenis: 'Pemasukan',
            tagihanId: { [Op.not]: null }
          },
          order: [['tanggal', 'DESC']]
        });

        const bayarPerTagihan = {};
        const kwitansiPerTagihan = {};
        transaksis.forEach(t => {
          bayarPerTagihan[t.tagihanId] = (bayarPerTagihan[t.tagihanId] || 0) + parseFloat(t.nominal);
          if (!kwitansiPerTagihan[t.tagihanId]) {
            kwitansiPerTagihan[t.tagihanId] = [];
          }
          kwitansiPerTagihan[t.tagihanId].push({
            tanggal: t.tanggal,
            nominal: parseFloat(t.nominal),
            nomorKwitansi: t.nomor_kwitansi || `#${t.id}`
          });
        });

        for (const tg of tagihans) {
          if (excludedIds.has(tg.id)) continue;

          const nominalTagihan = parseFloat(tg.nominal);
          const sudahDibayar = bayarPerTagihan[tg.id] || 0;
          const sisa = Math.max(0, nominalTagihan - sudahDibayar);
          const status = sisa <= 0 ? 'Lunas' : (sudahDibayar > 0 ? 'Cicilan' : 'Belum Lunas');

          ringkasanTagihan.totalTagihan += nominalTagihan;
          ringkasanTagihan.totalDibayar += Math.min(nominalTagihan, sudahDibayar);
          ringkasanTagihan.totalTunggakan += sisa;
          if (sisa > 0) ringkasanTagihan.jumlahBelumLunas += 1;

          rincianTagihan.push({
            id: tg.id,
            nama: tg.nama,
            keterangan: tg.keterangan || '-',
            nominal: nominalTagihan,
            sudahDibayar,
            sisa,
            status,
            riwayatBayar: kwitansiPerTagihan[tg.id] || []
          });
        }

        // Ambil Data Tabungan Santri
        const tabungans = await Tabungan.findAll({
          where: { santriId: selectedSantri.id },
          order: [['tanggal', 'DESC'], ['id', 'DESC']]
        });

        tabungans.forEach(tb => {
          const nom = parseFloat(tb.nominal);
          if (tb.tipe === 'Setor') {
            ringkasanTabungan.totalSetor += nom;
          } else {
            ringkasanTabungan.totalTarik += nom;
          }
          riwayatTabungan.push({
            id: tb.id,
            tanggal: tb.tanggal,
            nomorKwitansi: tb.nomor_kwitansi || `#${tb.id}`,
            tipe: tb.tipe,
            nominal: nom,
            keterangan: tb.keterangan || '-'
          });
        });

        ringkasanTabungan.saldoAkhir = ringkasanTabungan.totalSetor - ringkasanTabungan.totalTarik;
      }

      res.render('public/cek-tagihan', {
        lembagas,
        kelasList,
        filters: {
          lembagaId,
          kelasId,
          namaSantri,
          santriId: santriIdParam
        },
        matchedSantris,
        selectedSantri,
        rincianTagihan,
        ringkasanTagihan,
        riwayatTabungan,
        ringkasanTabungan
      });
    } catch (error) {
      console.error('[Public Cek Tagihan Error]', error);
      res.status(500).send('Terjadi kesalahan saat mencari data tagihan & tabungan santri.');
    }
  }
};
