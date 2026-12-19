# MIS 233 Final Project — İstanbul Metro Grafana Plugin

**Öğrenci:** Halime Beyza Eşgünoğlu  
**Ders:** MIS 233.01 Advanced Web Development (Boğaziçi University, Fall 2026)

---

## Kurulum ve Çalıştırma

```bash
cd esgunoglu-metroai-panel
npm install
npm run typecheck
npm run build
```

Geliştirme ve Grafana'yı çalıştırmak için (iki ayrı terminalde):

```bash
# Terminal 1
npm run dev

# Terminal 2
npm run server
```

Tarayıcıdan `http://localhost:3000` adresine gidip panel seçicisinden **All visualizations → Metro-Ai-Panel** seçilir.

---

## Şu Ana Kadar Yapılanlar ve Bonuslar

- **Zorunlu Şart:** Eklenti hatasız build oluyor, Grafana'da yükleniyor ve içinde `Developed by Halime Beyza Eşgünoğlu` görünüyor.
- **Panel Ayarları:** Geliştirici adı (`Developer Credit`), metro hattı seçimi (`M2`, `M4`, `M5`, `M11`), vurgu rengi (`Accent Color`) ve özet gösterim anahtarı.
- **Veri Yok Durumu:** Sorgu veri döndürmediğinde sahte veri yerine `"Henüz veri yok"` mesajı gösteriliyor.
- **Dokümantasyon & GitHub:** Public repo ve adım adım çalışma günlüğü.

---

## Çalışma Günlüğüm

### 19 Aralık Cumartesi

19 Aralık Cumartesi başladım. Antigravity ile nasıl yapacağım üzerine road map oluşturduk.
İlk olarak WSL 2 ve Ubuntu kuracağım.
PowerShell'i Yönetici olarak çalıştırdım. `wsl --install` komutunu girdim.
WSL 3.0.5 ve VirtualMachinePlatform bileşenlerini kurdum, Çıktı: `The operation completed successfully`
Bilgisayarı yeniden başlatıyorum.

Direkt Ubuntu'nun benden kullanıcı adı ve şifre sorarak açılacağını söylemişti ama böyle olmadı. Ubuntu açmaya çalıştığımda Store'a yönlendirildim.
`wsl --install -d Ubuntu --web-download` bu komut ile tekrar indirmem gerekiyor, sebebi ise WSL motoru kurulsa da Ubuntu işletim sisteminin indirilmemesi.
İndirdim kullanıcı adı ve şifrem var.
`hbeyza@DESKTOP-RVML6RR:/mnt/c/Windows/system32$` — bu şekilde Ubuntu kuruldu. Ama slaytta uyarıldığı için `/mnt/c` altında Docker çok yavaş çalışıyormuş bu yüzden işleri Ubuntu ana klasöründe (`~`) yapacağız.

Ubuntu içinde Node.js 24 kurduk: "Ödev slaytında Grafana eklenti şablonunun Node.js >= 24.5 istediği ve nvm kullanılması önerildiği yazıyor." Antigravity'nin söylediği komutları Ubuntu WSL terminaline yapıştırırken normal `Ctrl+V` işe yaramadı, sağ tık yapmam gerekiyormuş bunu öğrendim.
`node v24.24.0`, `npm 11.21.3` ve `git 2.53.0` kurulumlarını tamamladım.

Docker Desktop kurulumu da tamamlandı.
`hbeyza@DESKTOP-RVML6RR:~$ docker --version && docker compose version`
`Docker version 29.10.2, build 57d3ebd`
`Docker Compose version v5.8.1`

Docker Desktop + WSL2 entegrasyonu doğrulandı, `~/mis233-final` altında `@grafana/create-plugin` ile `esgunoglu-metroai-panel` şablonunu oluşturdum.
`cd ~/mis233-final/esgunoglu-metroai-panel && npm install && ls -la src src/components` — bu komutu çalıştırmamı söyledi, yaptım. Çıktı olarak `npm warn` ve `27 vulnerabilities` geldi ama sorun yokmuş.

Şablonun hatasız build alıp almamasını test etmek ve kod dosyalarının mevcut içeriğini görmek için bir komut çalıştırdım: `npm run build && echo "---TYPES---" && cat src/types.ts && echo "---MODULE---" && cat src/module.ts && echo "---PANEL---" && cat src/components/SimplePanel.tsx` — 584 milisaniyede hatasız build aldım.

Ben konu/veri olarak İstanbul Metrolarını seçmiştim. İlk çalışan sürümü (içinde adımın, İstanbul Metro başlığının, çalışan panel ayarlarının ve boş veri mesajının olduğu başlangıç kodunu: `types.ts`, `module.ts`, `SimplePanel.tsx`) hazırladık.
`cp "/mnt/c/Users/hbeyz_wm3/Downloads/MIS233/FINAL PROJECT/staging/panel/types.ts" src/types.ts && cp "/mnt/c/Users/hbeyz_wm3/Downloads/MIS233/FINAL PROJECT/staging/panel/module.ts" src/module.ts && cp "/mnt/c/Users/hbeyz_wm3/Downloads/MIS233/FINAL PROJECT/staging/panel/SimplePanel.tsx" src/components/SimplePanel.tsx && npm run typecheck && npm run build` — bunu çalıştırdım.

`npm run dev` ve `npm run server` ile Grafana'yı (`http://localhost:3000`) açtım. `All visualizations` altından `Metro-Ai-Panel`'i seçtim; panelde `"Developed by Halime Beyza Eşgünoğlu"` yazısı ve örnek veri (1 seri, 720 nokta, son değer 53.34) düzgün şekilde göründü.