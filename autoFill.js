const { chromium } = require('playwright');
const XLSX = require('xlsx');

// =========================
// BACA EXCEL
// =========================
const workbook = XLSX.readFile('dataTest.xlsx');
const sheetName = workbook.SheetNames[0];
const sheet = workbook.Sheets[sheetName];
const data = XLSX.utils.sheet_to_json(sheet);



async function openModalWithRetry(page, maxTry = 6) {
    for (let i = 0; i < maxTry; i++) {
        console.log(`Cek modal percobaan ${i + 1}`);

        const isShown = await page.evaluate(() => {
            const modal = document.querySelector('#modal-tambah-usaha');
            return modal && modal.classList.contains('show');
        });

        if (isShown) {
            console.log(' Modal dah  kebbuka');
            return true;
        }

        console.log('Modal belum kebuka, klik tbutton tambah');
        await page.waitForSelector('#tambah-usaha-btn', { state: 'visible' });
        await page.click('#tambah-usaha-btn');

        // kasih jeda biar animasi & JS jalan
        await page.waitForTimeout(5000);
    }

    throw new Error(' Modal gak muncul, terminate task : matchapro kemungkinan lebih lemot dari biasanya');
}


async function selectFromSelect2(page, selectId, value) {
    console.log(`🔽 Memilih: ${value}`);

    //  container Select2
    await page.click(`#select2-${selectId}-container`);

    // nunggu input search muncul
    await page.waitForSelector('.select2-search__field', { timeout: 1000 });

    // Clear 
    await page.fill('.select2-search__field', '');

    // fill dari excel ()
    await page.fill('.select2-search__field', value, { delay: 100 });

    // Tunggu hasil muncul
    await page.waitForSelector('.select2-results__option', { timeout: 1000 });

    //  option yang cocok (partial match)
    await page.click(`.select2-results__option:has-text("${value}")`);

    console.log(`✅ Terpilih: ${value}`);
    await page.waitForTimeout(1000);
}



async function pilihKabko(page, kabko) {
    await selectFromSelect2(page, 'tt_kabupaten', kabko);

    // Tunggu kecamatan siap
    await page.waitForTimeout(1000);
}



async function pilihKecamatan(page, kec) {
    await selectFromSelect2(page, 'tt_kecamatan', kec);

    // Tunggu desa siap
    await page.waitForTimeout(1000);
}

async function pilihDesa(page, desa) {
    await selectFromSelect2(page, 'tt_desa', desa);
}



(async () => {
    const browser = await chromium.launch({
        headless: false,
        slowMo: 300
    });

    const page = await browser.newPage();

    // for (let i = 0; i < data.length; i++) {
    for (let i = 0; i < data.length; i++) {

        const row = data[i];
        console.log(row)
        console.log(`\nproses  data ke-${i + 1}`);
        console.log(`\nSilakan Login`);

        await page.goto('https://matchapro.web.bps.go.id/dirgc');
        await page.waitForTimeout(1000);
        await page.waitForSelector('#tambah-usaha-btn', { state: 'visible' });
        console.log('Mulai buka modal...');
        await openModalWithRetry(page, 3);
        // console.log(' Tombol tampil');
        // await page.click('#tambah-usaha-btn');
        console.log("button tambah ke click")

        // await page.waitForSelector('#modal-tambah-usaha', { state: 'visible' });
        // await page.waitForFunction(() => {
        //     const modal = document.querySelector('#modal-tambah-usaha');
        //     return modal && modal.classList.contains('show');
        // });

        console.log(`Modal tAMbah usaha dah kebuka`);

        await page.fill('#tt_nama_usaha', row.namaUsaha);
        console.log("keisi: " + row.namaUsaha)
        await page.fill('#tt_alamat', row.alamatUsaha);
        console.log("keisi: " + row.alamatUsaha)

        // await page.selectOption('#provinsi', { label: row.provinsi });
        await page.waitForTimeout(1000);
        console.log("checkpoint")

        await pilihKabko(page, row.kabko);
        await pilihKecamatan(page, row.kec);
        await pilihDesa(page, row.desaKelurahan);

        await page.fill('#tt_latitude', row.lat.toString());
        console.log("keisi: " + row.lat)
        await page.fill('#tt_longitude', row.long.toString());
        console.log("keisi: " + row.long)


        await page.click('#save-tambah-usaha-btn');

        await page.waitForSelector('#modal-tambah-usaha', { state: 'hidden' });

        console.log(`Data ke-${i + 1} berhasil diinput`);

        // Tunggu Swal muncul
        await page.waitForSelector('.swal2-confirm.swal2-styled', { timeout: 1000 });

        // Klik OK
        await page.click('.swal2-confirm.swal2-styled');

        console.log('✅ Swal dikonfirmasi');


        await page.waitForTimeout(1000);
    }
})();
