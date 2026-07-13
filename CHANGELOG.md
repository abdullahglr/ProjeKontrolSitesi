# Changelog - Proje Kontrol Sitesi

## [2026-04-27] - Analiz Düzeltmeleri ve Yedekleme (Export/Import) Özelliği

### Eklenenler (Added)
* **İçe / Dışa Aktar (Backup & Restore):** 
  * Sol menünün (sidebar) en altına iki yeni buton eklendi (`btn-export-data` ve `btn-import-data`).
  * `app.js` dosyasına projelerin, görevlerin ve notların tamamını `proje_kontrol_yedek_YYYY-MM-DD.json` adıyla dışa aktarma işlevi yazıldı.
  * Önceden kaydedilmiş bu JSON dosyasını içe aktararak (import) projeleri geri yükleme işlevi yazıldı.
  * Butonlar için `style.css` içerisinde `.sidebar-footer` tasarımı oluşturuldu.

### Düzeltilenler (Fixed)
* **Analiz Sayfası Görüntüleme Hatası (Analytics Rendering Bug):**
  * `Chart.js` kütüphanesi CDN üzerinden (`file:///` protokolü ile) yüklenemediğinde veya geciktiğinde sayfanın tamamen çökmesini ve hiçbir şey göstermemesini engelleyen bir kontrol eklendi.
  * Artık Chart.js yüklenemediğinde Analiz sekmesi çökmeden kullanıcıya hata mesajı (internet bağlantısını kontrol etmesi gerektiği) gösteriyor.
  * Grafiklerin oluşturulduğu tüm `Chart` tanımlamaları (Genel Analiz ve Proje Analizi) `try-catch` blokları içerisine alınarak hata yakalama (error handling) sistemi güçlendirildi.
  * Öncelik (Priority) grafiğinde sadece tamamlanmamış görevlerin değil, tüm görevlerin (low, mid, high) doğru şekilde sayılması ve gösterilmesi düzeltildi.
