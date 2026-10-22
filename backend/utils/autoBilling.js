const { Lembaga, Tagihan } = require('../models');
const { Op } = require('sequelize');

const monthNames = [
  "Januari", "Februari", "Maret", "April", "Mei", "Juni",
  "Juli", "Agustus", "September", "Oktober", "November", "Desember"
];

// Helper untuk mendapatkan daftar bulan dari awal tahun ajaran (Juli) sampai bulan berjalan
function getAcademicMonthsUpToNow(date = new Date()) {
  const currentYear = date.getFullYear();
  const currentMonthIndex = date.getMonth(); // 0 = Jan, 6 = Jul, 7 = Aug, 9 = Oct
  const targetMonths = [];

  // Tahun ajaran di madrasah/sekolah Indonesia dimulai bulan JULI (index 6).
  if (currentMonthIndex >= 6) {
    // Semester 1: Juli s/d bulan saat ini (Juli - Desember tahun berjalan)
    for (let m = 6; m <= currentMonthIndex; m++) {
      targetMonths.push({ monthIndex: m, monthName: monthNames[m], year: currentYear });
    }
  } else {
    // Semester 2: Januari s/d Juni tahun berjalan.
    // Tagihan semester 1 (Juli - Desember tahun kemarin)
    for (let m = 6; m <= 11; m++) {
      targetMonths.push({ monthIndex: m, monthName: monthNames[m], year: currentYear - 1 });
    }
    // Tagihan semester 2 (Januari s/d bulan saat ini)
    for (let m = 0; m <= currentMonthIndex; m++) {
      targetMonths.push({ monthIndex: m, monthName: monthNames[m], year: currentYear });
    }
  }

  return targetMonths;
}

module.exports = {
  generateMonthlySPP: async () => {
    try {
      const lembagas = await Lembaga.findAll();
      const targetMonths = getAcademicMonthsUpToNow();

      for (const lembaga of lembagas) {
        if (lembaga.nama.toLowerCase().includes('madrasah')) {
          continue; // Madrasah tidak perlu tagihan SPP otomatis
        }

        // Tentukan nominal default per lembaga
        let defaultNominal = 150000;
        const previousSPP = await Tagihan.findOne({
          where: {
            nama: { [Op.like]: 'SPP%' },
            lembagaId: lembaga.id,
            santriId: null
          },
          order: [['createdAt', 'DESC']]
        });

        if (previousSPP && parseFloat(previousSPP.nominal) > 0) {
          defaultNominal = parseFloat(previousSPP.nominal);
        }

        for (const item of targetMonths) {
          const expectedName = `SPP ${item.monthName} ${item.year}`;

          // Cek apakah tagihan SPP bulan ini untuk lembaga ini sudah ada
          const existingTagihan = await Tagihan.findOne({
            where: {
              nama: expectedName,
              lembagaId: lembaga.id,
              santriId: null
            }
          });

          if (!existingTagihan) {
            await Tagihan.create({
              nama: expectedName,
              nominal: defaultNominal,
              lembagaId: lembaga.id,
              santriId: null,
              keterangan: `Tagihan SPP otomatis dibuat sistem (${item.monthName} ${item.year})`
            });
            console.log(`[AutoBilling] Tagihan '${expectedName}' berhasil dibuat untuk ${lembaga.nama} dengan nominal ${defaultNominal}`);
          }
        }
      }
    } catch (error) {
      console.error('[AutoBilling] Error saat men-generate SPP bulanan:', error.message);
    }
  }
};
