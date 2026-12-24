# MIS 233 Final Project — İstanbul Metro Grafana Plugin

**Öğrenci:** Halime Beyza Eşgünoğlu  
**Ders:** MIS 233.01 Advanced Web Development (Boğaziçi University, Fall 2026)

---

## Kurulum ve Çalıştırma

```bash
cd esgunoglu-metroai-datasource
npm install
npm run typecheck
npm run build

cd ../esgunoglu-metroai-panel
npm install
npm run typecheck
npm run build
```

Geliştirme ve Grafana'yı çalıştırmak için (iki ayrı terminalde):

```bash

# Terminal 1
cd esgunoglu-metroai-panel
npm run dev

# Terminal 2
cd esgunoglu-metroai-panel
npm run server

```

Tarayıcıdan `http://localhost:3000` adresine gidip panel seçicisinden **All visualizations → Metro-Ai-Panel** seçilir. Grafana içinde Connections → Data sources altından esgunoglu-metroai-datasource eklenip Save & test yapılır, ardından docs/istanbul-metro-dashboard.json içe aktarılabilir veya yeni panel eklenir.

---

## Şu Ana Kadar Yapılanlar ve Bonuslar

- **Zorunlu Şart:** Eklenti hatasız build oluyor, Grafana'da yükleniyor ve içinde `Developed by Halime Beyza Eşgünoğlu` görünüyor.

- **Panel Ayarları:** Geliştirici adı (`Developer Credit`), metro hattı seçimi (`M2`, `M4`, `M5`, `M11`), vurgu rengi (`Accent Color`) ve özet gösterim anahtarı.

- **Veri Yok Durumu:** Sorgu veri döndürmediğinde sahte veri yerine `"Henüz veri yok"` mesajı gösteriliyor.

- **Dokümantasyon & GitHub:** Public repo ve adım adım çalışma günlüğü.

- **İnteraktif Grafik & Hover (Panel Ops):** SVG zaman serisi grafiği, kayan medyan çizgisi, fareyle üzerine gelince (`hover`) saat/değer/z-skoru gösteren tooltip, tıklayarak nokta sabitleme ve küçük panellerde taşma yapmayan responsive düzen.

- **Client-Side AI Analizi:** Kayan pencere (**Rolling Window Median / MAD**) tabanlı anomali tespiti ve son pencereden **Doğrusal Regresyon (Linear Regression)** ile trend tahmini; sağ menüden canlı pencere boyutu, hassasiyet (`MAD k`) ve tahmin adımı ayarları.

- **Unit Testler & Temiz Kod:** Analiz motoru ayrı modülde (`src/utils/metroAnalyzer.ts`) yazıldı ve `src/utils/metroAnalyzer.test.ts` içinden doğrudan import edilerek 5 Jest testiyle doğrulandı.

- **Custom Datasource Plugin (Datasource add + ops):** `esgunoglu-metroai-datasource` eklentisi geliştirildi. M2/M4/M5/M11 hatları için Mock Metro Dataset, canlı İBB Açık Veri CKAN API sorgu modu, Time Series / Table çıktı formatı ve `Simulate Unreachable API Error` hata simülasyonu eklendi.

- **Grafana Proxy & Gerçek API Testi:** `plugin.json` içindeki `routes` tanımıyla Grafana backend proxy'si üzerinden `data.ibb.gov.tr` CKAN API'sine CORS engeli olmadan erişildi; `Save & test` gerçek HTTP isteği atarak **`42 datasets found`** sonucunu doğruluyor.

- **Veri Kaynağı Şeffaflığı:** `İBB CKAN API` modu canlı yolcu verisi değil, İBB Açık Veri Portalı'ndaki raylı sistem **veri setlerinin kataloğunu / listesini** (`title`, `resources`, `organization`) getirir; `Mock Metro Dataset` modu ise **sentetik olarak üretilmiş** hat bazlı yolcu yoğunluğu ve bilinen anomali sıçramalarını (`is_anomaly`) içerir.

- **Dinamik Seri Başlığı:** Panelin `Use Series Name from Data Source` seçeneğiyle sağ üst etiket doğrudan veri kaynağından gelen serinin adından alınır (M4 verisi yanlışlıkla M2 etiketiyle gösterilmez).

- **AI Benchmark & Ölçüm (VBB):** Veri kaynağının bilinen noktalara yerleştirdiği 3 sıçrama (`is_anomaly`) üzerinden panelin Rolling Median/MAD algoritması ölçüldü:
**TP=3, FP=1, FN=0 (Precision: %75, Recall: %100, F1: %86)** -- M4 hattı
**TP=3, FP=0, FN=0 (Precision %100, Recall %100, F1 %100)** -- M2 Hattı

- **Hata Yönetimi & Additional Panel:** API hatası geldiğinde panelde kırmızı hata kutusu gösterildi; aynı dashboard'da iki farklı panel birlikte çalıştırıldı.

- **Datasource Unit Testleri:** `esgunoglu-metroai-datasource/src/datasource.test.ts` içinde 6 Jest testi geçirildi.

- **YouTube Demo Video (+1):** 1–2 dakikalık çalışma videosu YouTube'da yayınlandı.

---

## Demo Video ve Ekran Görüntüleri

- **YouTube Demo Videosu:** https://youtu.be/QHmmwhThyOU
- **Dashboard JSON:** [`docs/istanbul-metro-dashboard.json`](docs/istanbul-metro-dashboard.json)

### Ana Dashboard (M2 Yeşil & M4 Pembe Paneller + AI Benchmark)
![Ana Dashboard](docs/dashboard-main.png)

### Hover Tooltip & Nokta Sabitleme
![Hover Tooltip](docs/hover-tooltip.png)

### Hata Simülasyonu (503 Unreachable API)
![Hata Simülasyonu](docs/error-simulation.png)

### Datasource Bağlantı Testi (`Save & test`)
![Datasource Testi](docs/datasource-test.png)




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

İlk çalışan halimi kaybetmemek için VS Code üzerinden `~/mis233-final` içine `.gitignore` (`node_modules/` ve `dist/` hariç) ve `README.md` dosyalarını oluşturarak Git deposuna çevirdim.

VS Code'da Türkçe karakterlerin etrafında sarı kutular çıkınca bozuldu sandım ama editörün `Unicode Highlight` özelliğiymiş, dosyada bir sorun yokmuş.
`git init && git branch -M main` ile repoyu başlattım, `git add .` ve `git commit` ile 70 dosyayı ilk commit olarak kaydettim (`db312ed`).

GitHub'da `mis233-final-metro-grafana` adında public repo açtım. İlk `git push -u origin main` denememde repo linkinde harf hatası (`...grafan.git`) yaptım ve bu link problemini `git remote set-url` ile düzelttim.

GitHub artık terminalden normal hesap şifresi kabul etmiyormuş: `Password authentication is not supported` hatası aldım. Bunun yerine GitHub Developer Settings'ten `repo` yetkili Personal Access Token (classic) oluşturdum. `git config --global credential.helper store` ayarını yaptım. Bu ayar sayesinde bir daha password sormayacak.

Bu kısımda aldığım tokeni copy paste ile bir türlü giremedim, en sonunda elle yazdığımda oldu. `rm -f ~/.git-credentials` ile hatalı denemeleri sildim. `&& git push -u origin main` ile token'ı temizce girince 97 nesne başarıyla GitHub'a yüklendi.

Molaya geçmeden önce `npm run test:ci` çalıştırarak Jest test ortamının da hazır olduğunu doğruladım (`No tests found, exiting with code 0`). Böyle demesinin sebebi henüz test dosyası eklememiş olmamız.


### 20 Aralık Pazar

Sabah tekrardan bonusları yapmak için başladım. Panel Ops, Client-Side AI ve Unit Test bonuslarını ekledim. Analiz fonksiyonlarını ayrı bir dosyaya (`src/utils/metroAnalyzer.ts`) taşıdık. Test dosyasını (`src/utils/metroAnalyzer.test.ts`) direkt bu dosyayı import edecek şekilde yazdı. Basit ortalama yerine Rolling Window Medyan + MAD tabanlı anomali tespiti ve doğrusal regresyonla trend tahmini ekledik. `SimplePanel.tsx`, `types.ts` ve `module.ts` dosyalarını SVG grafik, hover tooltip, nokta sabitleme ve yeni AI ayarlarıyla güncellettim. (Bu kısmı AI ile yazdım, ne yaptığımızı anlamakta zorlandım biraz.)
                                                                                                   
`npm run test:ci && npm run typecheck && npm run build` komutunu 3. terminalde çalıştırdım. 5/5 Jest testi geçti ve TypeScript hatasız çıktı. Başlangıçta yeni ayarların tamamını göremediğimi sandım, sebebi tarayıcının önbellekte eski dosyayı tutmasıymış. Bunu AI sorunca local hostu gizli sekmede açmayı dene dedi. Bu sefer username ve password istedi. Slaytlarda yazdığı üzere admin admin girince sayfa açıldı buna şaşırdım açıkcası. Sonrasında yine normal sekmede sayfayı yenilediğimde hem `Istanbul Metro Dashboard` hem de `Provisioned metro-ai-panel dashboard` dashboard'unda yeni grafik ve AI ayarları geldi.

AI attığım ikinci ekran görüntümde panelde dikey kaydırma çubuğu çıkıp adımı aşağı ittiğini fark ettik; `SimplePanel.tsx` içinde `reservedHeight` ve `flex-shrink` düzenlemesi yapınca kaydırma çubuğu kayboldu ve ismim rahatça gözüktü. 

__________________________________
Şimdi "İstanbul Metro Datasource Plugin'ini (+5 Datasource add + +3/5 Datasource ops + AI Precision/Recall Benchmark!)" bonuslarını yapacağım. 

Üçüncü terminalde `cd ~/mis233-final && npx @grafana/create-plugin@latest` çalıştırdım. Bana sorular sordu: 

> ✔ Select a plugin type · datasource
>✔ Add a backend to support server-side functionality? (alerting, advanced authentication, public dashboards, etc) (y/N) · false
>✔ Enter a name for your plugin · metroai-datasource
>✔ Enter your organization name (usually your Grafana Cloud org) · esgunoglu
şeklinde cevaplar verdim. 

`cd ~/mis233-final/esgunoglu-metroai-datasource && npm install && ls -la src src/components` çalıştırdım, npm install yapıldı AI çıktıyı istedi, amacı kodları şablona uygun yazmak. Bunun için bir okuma komutu çalıştırdım. `cat src/types.ts && echo "---DS---" && cat src/datasource.ts && echo "---QE---" && cat src/components/QueryEditor.tsx && echo "---CE---" && cat src/components/ConfigEditor.tsx && echo "---PANEL_COMPOSE---" && cat ../esgunoglu-metroai-panel/docker-compose.yaml` 

AI buna uygun kodları (staging/datasource/) altında değiştirdi, yaptığı değişikleri copy paste ediyorum:
>`types.ts & metroDataset.ts`: M2, M4, M5 ve M11 metro hatları için >yolcu yoğunluğu profili, bilinen sıçramalı AI Benchmark (is_anomaly) >veri üretimi ve İBB Açık Veri CKAN API ayrıştırıcısı.
>`datasource.ts`: 3 mod (Mock Metro + AI Benchmark, İBB Open Data CKAN >API, Simulate Unreachable API Error), Time Series / Table çıktı formatı >ve testDatasource().
>`QueryEditor.tsx & ConfigEditor.tsx`: Hat seçimi, mod seçimi, nokta >sayısı, bilinen anomali sayısı ve "Developed by Halime Beyza Eşgünoğlu" >imzası.
>`datasource.test.ts`: 4 adet Jest unit testi (time-series, table, error >simulation, testDatasource).

3.terminalde `esgunoglu-metroai-datasource` klasöründeyken uzun bir kod çalıştırdım. Amaç hem kopyalayıp test + build alması hem de iki eklentiyi aynı Grafana'ya bağlamak için `docker-compose-base.yaml` içeriğini göstermesi. 

Çıktıya göre testler geçti ve sıfır hata var, 708ms'de build.
Şimdi ikisini `esgunoglu-metroai-panel ve esgunoglu-metroai-datasource` aynı Grafana serverda birbirine bağlıcaz.

//NOT//
esgunoglu-metroai-panel (grafik ve AI analizi yapan panel eklentisi)
esgunoglu-metroai-datasource (az önce oluşturulan İstanbul Metro veri kaynağı eklentisi)
//

Connections → Data sources kısmından data sourceımı ekleyip Save & test ile doğruladım. 
-İlk başta data modunu değiştirince yani `Simulate Unreachable API Error ve İBB Open Data CKAN API` seçtiğimde panel veri boş sanıp "Henüz veri yok" yazıyordu. `SimplePanel.tsx` içine data.error kontrolü ekleyince API hata durumunda doğrudan kırmızı "Veri Kaynağı Hatası" kutusu görünmeye başladı. 

-Dashboard'da iki paneli (solda Random Walk, sağda kendi esgunoglu-metroai-datasource kaynağım) yan yana koyup AI F1 / Precision: 86% / 75% (TP=3, FP=1, FN=0) sonucunu canlı gördüm ve dashboard'u kaydettim. 

+1 additional panel kısmını da yaptım. İlk başta iki paneldeki görünen veri farklı olmasına rağmen başlıkların ikisi de M2'ydi bu kafamı karıştırdı. AI sorunca etiket panelin default ayarından geldiğini söyledi bu yüzden değiştirdim. Metro hatları gerçek hayattakiyle uyumlu olsun diye M4 pembe ve M2 yeşil olacak şekilde renklerini değiştirdim.

AI bana "M2'de %100 F1, M4'te %86 F1 ölçüldüğü"nü README'ye eklememi istedi. Ben ne olduğunu tam anlamadım ve sordum. Cevabı öğretici olduğu için buraya da kopyalıyorum:


>Veri kaynağımız test için hem M2 hem M4 verisinin içine yerini >bildiğimiz 3 tane ani kalabalık sıçraması koydu. Panelin AI algoritması da bu sıçramaları tahmin etmeye çalıştı. Sonuçları şöyle okuyoruz:>

>TP (Doğru Alarm): Gerçekten sıçrama olan noktayı yakalaması.
>FP (Yanlış Alarm): Aslında normal olan bir noktaya yanlışlıkla "anomali" demesi.
>FN (Kaçırılan): Gerçek sıçramayı fark edememesi.
>Precision (Kesinlik): Verdiği alarmların yüzde kaçı doğru çıktı?
>Recall (Yakalama): Gerçek 3 sıçramanın yüzde kaçını yakaladı?
>F1 Skoru: Precision ve Recall'un tek bir genel başarı puanında >birleşimi (%100 = kusursuz).>

>M2 Hattında (F1 = %100): 3 sıçramanın 3'ünü de yakaladı (TP=3), hiç yanlış alarm vermedi (FP=0), hiç kaçırmadı (FN=0) → %100 başarı.
>M4 Hattında (F1 = %86): 3 sıçramanın 3'ünü de yakaladı (TP=3, FN=0), ama 2. sıçramadan hemen sonraki iniş noktasını da sıçrama sanıp 1 tane yanlış alarm verdi (FP=1). Yani 4 alarmın 3'ü doğru (Precision = 3/4 = >%75, F1 = %86).




### 24 Aralık Perşembe

-Grafana'yı tekrar açtığımda dashboard başlığının Description'a yazıldığı için "New dashboard" olarak göründüğünü fark ettim. Settings üzerinden başlığı "Istanbul Metro Dashboard" olarak düzelttim ve JSON modelini `docs/istanbul-metro-dashboard.json` olarak exportladım.

-Artık son screenshoot ve video kaydı kısmına geldim. Gerekli görüntüleri ss aldım ve `docs/` klasörüne kaydettim. Panel (5/5) ve Datasource (4/4) Jest testlerinin geçişini ve Grafana üzerindeki tüm özellikleri gösteren demo videoyu çekip YouTube'a yükledim (https://youtu.be/QHmmwhThyOU).

Mehmet Hocamın feedbackine göre güncellemeler yaptım:
-`esgunoglu-metroai-datasource/src/plugin.json` içine routes ekleyerek Grafana backend proxy'si üzerinden İBB API'sine CORS olmadan bağlandım. -Save & test butonunu gerçek API isteği atacak hale getirdim (42 datasets found)
-panel başlık etiketini gelen serinin adına bağladım.
-İBB modunun veri seti kataloğu getirdiğini ve mock verinin sentetik olduğunu hem arayüzde hem README'de belirttim.
-kurulum komutlarına `cd esgunoglu-metroai-panel` klasörünü ekledim.