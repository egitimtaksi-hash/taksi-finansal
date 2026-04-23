# Yaka Taksi - GitHub + Google Sheets Kurulumu

Bu proje backend olmadan calisir:
- Veri kaynagi: Google Sheets
- API: Google Apps Script Web App
- Hosting: GitHub Pages (ucretsiz)
- Analiz: Frontend tarafinda (React)

## 1) Google Sheets kolanlari

Bu kolonlar kullaniliyor:
- date
- driver
- totalKm
- dailyKm
- revenue
- fuel
- expense
- note

Not: `apps-script/Code.gs` dosyasi ilk calistiginda bu kolonlari `logs` sayfasinda otomatik olusturur.

## 2) Google Apps Script kurulumu

1. Verdiginiz Sheets dosyasini acin.
2. `Extensions > Apps Script` menusu ile script editoru acin.
3. `apps-script/Code.gs` icerigini oldugu gibi yapistirin.
4. `Deploy > New deployment` secin.
5. Type: `Web app`
6. Execute as: `Me`
7. Who has access: `Anyone`
8. Deploy edin ve size verilen URL'yi kopyalayin (sonu `/exec` olmali).

## 3) Frontend ortam degiskeni

`frontend/.env.example` dosyasini `frontend/.env` olarak kopyalayin ve URL'yi yazin:

```env
REACT_APP_API_URL=https://script.google.com/macros/s/XXXXX/exec
```

## 4) Local test

```bash
cd frontend
npm install
npm start
```

## 5) GitHub Pages deploy

1. `frontend/package.json` icinde `homepage` alanindaki `YOUR_GITHUB_USERNAME` degerini kendi kullanici adinizla degistirin.
2. Deploy komutlari:

```bash
cd frontend
npm install
npm run deploy
```

Bu komut `gh-pages` branch'ine build dosyasini yukler.

## 6) GitHub'da otomatik calisma

Proje static oldugu icin server ucreti yoktur.
Tum veri islemleri Google Sheets + Apps Script uzerinden yapilir.
