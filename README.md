# 🗂️ Proje Kontrol — Kişisel Proje Yönetim Uygulaması

> Tamamen tarayıcı tabanlı, sıfır kurulum gerektiren, verilerini **localStorage**'da saklayan minimalist bir kişisel proje yönetim aracı.

![HTML](https://img.shields.io/badge/HTML5-E34F26?style=flat&logo=html5&logoColor=white)
![CSS](https://img.shields.io/badge/CSS3-1572B6?style=flat&logo=css3&logoColor=white)
![JavaScript](https://img.shields.io/badge/JavaScript-F7DF1E?style=flat&logo=javascript&logoColor=black)
![Chart.js](https://img.shields.io/badge/Chart.js-FF6384?style=flat&logo=chartdotjs&logoColor=white)

---

## ✨ Özellikler

| Özellik | Açıklama |
|---|---|
| 📋 **Proje Kartları** | Renk kodlu, ilerleme çubuklu proje paneli (Dashboard) |
| ✅ **Görev Yönetimi** | Görev ekleme, tamamlama, öncelik (Düşük / Orta / Yüksek) ayarlama |
| 📝 **Notlar** | Her projeye özel not kartları |
| 🕸️ **Graf Görünümü** | Obsidian tarzı, fizik simülasyonlu proje-görev ilişki grafiği |
| 📊 **Analiz Sayfası** | Chart.js ile proje durumu, görev tamamlanma ve öncelik dağılımı grafikleri |
| 🤖 **AI Asistan** | Yerel kural motoruyla kişiselleştirilmiş üretkenlik önerileri |
| 💾 **Dışa / İçe Aktar** | Tüm verileri `.json` dosyası olarak yedekleme ve geri yükleme |
| 🌙 **Dark Mode** | Tam karanlık, göze yatay tasarım |

---

## 🚀 Kurulum (Sıfır Kurulum!)

Hiçbir kurulum, `npm install`, sunucu ya da veritabanı **gerekmez.**

```bash
# Repoyu klonla
git clone https://github.com/abdullahglr/ProjeKontrolSitesi.git

# index.html dosyasını tarayıcında aç — hepsi bu kadar!
```

Veya doğrudan [GitHub Pages](https://abdullahglr.github.io/ProjeKontrolSitesi) üzerinden kullanabilirsin.

---

## 🗃️ Proje Yapısı

```
ProjeKontrolSitesi/
├── index.html      # Ana sayfa & tüm HTML yapısı
├── style.css       # Dark-mode tasarım sistemi (Vanilla CSS)
├── app.js          # Tüm uygulama mantığı (Vanilla JS, ~1000 satır)
└── CHANGELOG.md    # Değişiklik geçmişi
```

---

## 🛠️ Kullanılan Teknolojiler

- **HTML5 / Vanilla CSS / Vanilla JS** — Framework yok, bağımlılık yok
- **[Chart.js 4.4](https://www.chartjs.org/)** — Analiz sayfasındaki grafikler için (CDN üzerinden)
- **Google Fonts — Inter** — Tipografi
- **localStorage** — Veri kalıcılığı (tarayıcı kapatılsa bile veriler durur)

---

## 📸 Ekran Görüntüleri

| Dashboard | Graf Görünümü | Analiz |
|---|---|---|
| Proje kartları, durum ve ilerleme | Fizik tabanlı ilişki grafiği | Chart.js grafikleri |

---

## 📄 Lisans

MIT — Dilediğiniz gibi kullanabilir, değiştirebilir ve dağıtabilirsiniz.

---

<p align="center">Made with ❤️ — Sıfır bağımlılık, maksimum verimlilik.</p>
