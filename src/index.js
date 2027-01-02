import { DurableObject } from "cloudflare:workers";

// ============ OYUN KART VERİLERİ (v1.0.5 GENİŞLETİLMİŞ DESTE) ============
const LEADERS = [
  { id: 'muhalefet', name: 'Daimi Ana Muhalefet', ico: '📢', power: '2. turdan itibaren turda 1 kez rakibin büyük Vaat kartını (≥5) yarıya düşürür.' },
  { id: 'muteahhit', name: 'Müteahhit Dostu', ico: '🏗️', power: 'Proje, Metro, Kanal veya Uzay vaatlerinden +2 ekstra Oy alır.' },
  { id: 'fenomen', name: 'Sosyal Medya Fenomeni', ico: '📱', power: 'Negatif Gündem krizlerinden etkilenmez; her 3 turda +2 Oy alır.' },
  { id: 'kulis_kurdu', name: 'Kulis Kurdu', ico: '🦊', power: 'Kart çaldığında veya pazarlık yaptığında +2 ekstra Oy alır.' },
  { id: 'populist', name: 'Popülist Karizma', ico: '🎤', power: 'Tur sonunda elinde 1 veya hiç kart kalırsa +3 Oy kazanır.' },
  { id: 'teknokrat', name: 'Teknokrat Ekonomist', ico: '📊', power: 'Dolar/Enflasyon krizlerinden -1 etkilenir; her tur ilk Vaat kartına +1 Oy alır.' },
  { id: 'belediye', name: 'Belediye Yıldızı', ico: '🚇', power: '2. turdan itibaren her kendi tur başında garantili +1 Oy alır.' },
  { id: 'bagimsiz', name: 'Sürpriz Bağımsız', ico: '🃏', power: 'En düşük puandayken oynadığın her Vaat +3 ekstra Oy verir.' },
];

// ============ GİZLİ GÖREV KARTLARI (v1.0.12) ============
const MISSIONS = [
  { id: 'play_kulis_3', title: 'Kulis Ustası', ico: '🔥', desc: '4 Kulis kartı oyna → +3 Oy bonus!', goal: 4, reward: 3 },
  { id: 'play_vaat_3', title: 'Vaat Makinesi', ico: '🎁', desc: '4 Vaat kartı oyna → +3 Oy bonus!', goal: 4, reward: 3 },
  { id: 'use_joker_1', title: 'Stratejist', ico: '🎟️', desc: 'Joker kartını kullan → +2 Oy bonus!', goal: 1, reward: 2 },
  { id: 'reach_25', title: 'Hızlı Çıkış', ico: '🚀', desc: '25 Oy puanına ulaş → +2 Oy bonus!', goal: 25, reward: 2 },
  { id: 'steal_1', title: 'Gölge Hamlesi', ico: '🕵️', desc: 'Bir rakipten kart veya Oy çal → +3 Oy bonus!', goal: 1, reward: 3 },
  // Yeni 7 Gizli Görev (v1.0.45 — Toplam 12!)
  { id: 'play_kulis_6', title: 'Sabotaj Ustası', ico: '🔥', desc: '6 Kulis kartı oyna → +5 Oy bonus!', goal: 6, reward: 5 },
  { id: 'play_vaat_8', title: 'Büyük Vaatçi', ico: '📢', desc: '8 Vaat kartı oyna → +5 Oy bonus!', goal: 8, reward: 5 },
  { id: 'first_30', title: 'Hızlı Başkan', ico: '🚀', desc: 'Masada 30 Oy’a ilk ulaşan ol → +5 Oy bonus!', goal: 30, reward: 5 },
  { id: 'reach_35', title: 'İktidar Yürüyüşü', ico: '🏛️', desc: '35 Oy puanına ulaş → +3 Oy bonus!', goal: 35, reward: 3 },
  { id: 'double_play_2', title: 'Tam Mesai', ico: '🃏', desc: '5 ayrı turda 2’şer kart hakkını da kullan → +3 Oy bonus!', goal: 5, reward: 3 },
  { id: 'survive_sabotage_2', title: 'Krize Dayanıklı', ico: '🛡️', desc: 'Sabotajdan etkilenmeden 3 tur bitir → +3 Oy bonus!', goal: 3, reward: 3 },
  { id: 'kulis_hit_3', title: 'İlk Vuruş', ico: '🎯', desc: 'Rakiplere toplam 3 kez Kulis hasarı vur → +4 Oy bonus!', goal: 3, reward: 4 },
];

const GAME_MODES = {
  classic: { label: '🏛️ Normal', target: 50 },
  marathon: { label: '🏁 Maraton', target: 70 },
};

// ============ JOKER KARTLARI (OYUN BAŞINDA TORBADAN KURA!) ============
const JOKERS = [
  { id: 'double_next', title: '2X Vaat Çarpanı', ico: '✨', desc: 'Bir sonraki Vaat kartından 2 kat puan al!' },
  { id: 'double_dmg', title: '-2X Sabotaj Çarpanı', ico: '💥', desc: 'Bir sonraki Kulis saldırın rakibe 2 kat hasar vurur!' },
  { id: 'shield', title: 'Dokunulmazlık Kalkanı', ico: '🛡️', desc: 'Sana gelecek 1 sabotaj saldırısını tamamen engeller!' },
  { id: 'reroll', title: 'Acil Kabine Değişikliği', ico: '🔄', desc: 'Elindeki tüm kartları at, taze kart çek +1 Oy!' },
  { id: 'extra_move', title: 'Ekstra Hamle Hakkı', ico: '⚡', desc: 'Bu tur toplam 3 kart oynama hakkı kazan!' },
  // Yeni 5 Joker (v1.0.9)
  { id: 'mirror', title: 'Ayna Jokeri', ico: '🪞', desc: 'Sana atılan 1 sabotajı oynayana birebir geri yansıtır!' },
  { id: 'swap_hand', title: 'Takas Jokeri', ico: '🎭', desc: 'Seçtiğin rakiple elindeki tüm kartları değiştirir!', needsTarget: true },
  { id: 'reroll_gundem', title: 'Canlı Yayın Baskını', ico: '📺', desc: 'Gündem kartını iptal edip yeniden Gündem çeker!' },
  { id: 'hidden_score', title: 'Gizli Sandık', ico: '🤫', desc: 'Puanını 1 tur herkesten gizler (lider hedeflerine yakalanmazsın)!' },
  { id: 'magnet', title: 'Oy Mıknatısı', ico: '🧲', desc: 'En yüksek 2 rakipten 1’er Oy çekip kendine ekler!' },
];

const VAATLER = [
  // Eski dengeli puan sistemine dönüldü (v1.0.13)
  { id: 'cay', title: 'Bedava Doğalgaz & Çay', ico: '🍵', badge: '+4 OY', pts: 4, eff: '+4 Oy Puanı kazanırsın.' },
  { id: 'metro', title: 'Her Mahalleye Metro', ico: '🚇', badge: '+5 OY', pts: 5, eff: '+5 Oy (Müteahhit Dostu: +7!).', tag: 'proje' },
  { id: 'ikramiye', title: 'Çift Bayram İkramiyesi', ico: '💸', badge: '+6 OY', pts: 6, eff: 'Emekliden dev destek: +6 Oy.' },
  { id: 'telefon', title: 'Vergisiz Telefon & Net', ico: '📲', badge: '+4 OY', pts: 4, eff: 'Genç seçmen coştu: +4 Oy.' },
  { id: 'asgari', title: 'Asgari Ücrete Ara Zam', ico: '📈', badge: '+5 OY', pts: 5, eff: '+5 Oy al; diğer tüm rakipler -1 Oy.', allMinus: 1 },
  { id: 'uzay', title: 'Çılgın Uzay & Kanal Projesi', ico: '🚀', badge: '+8 / -2', pts: 8, gambleWin: 8, gambleLose: -2, eff: 'Yazı-Tura: Tura +8 Oy, Yazı -2 Oy!', gamble: true, tag: 'proje' },
  { id: 'yurt', title: 'Öğrenciye Ücretsiz Yurt', ico: '🎓', badge: '+4 OY', pts: 4, eff: 'Üniversite şehirlerinden +4 Oy.' },
  { id: 'esnaf', title: 'Esnafa Faizsiz Kredi', ico: '🏪', badge: '+4 OY', pts: 4, eff: 'Çarşı pazardan +4 Oy.' },
  { id: 'balkon', title: 'Balkon Konuşması Provası', ico: '🏛️', badge: '+4 OY', pts: 4, eff: 'Masa alkışladı: +4 Oy!' },
  { id: 'trafik', title: 'Trafiksiz Büyük Şehir', ico: '🚗', badge: '+7 OY', pts: 7, eff: '+7 Oy al ama sonraki tur başında -3 Oy!', debtNext: 3, tag: 'proje' },
  { id: 'festival', title: 'Ücretsiz Kültür Festivali', ico: '🎸', badge: '+3 +KART', pts: 3, eff: '+3 Oy ve 1 Kulis kartı çek.', drawKulis: 1 },
  { id: 'tarim', title: 'Köye Dönüş & Tarım', ico: '🚜', badge: '+5 OY', pts: 5, eff: 'Kırsaldan güçlü destek: +5 Oy.' },
  { id: 'miting', title: 'Mitingde Kalabalık Şov', ico: '🚩', badge: '+3 ÇAL', pts: 3, eff: '+3 Oy ve sıradaki rakibinden 2 Oy çek!', stealNext: 2 },
  { id: 'mulakat', title: 'Mülakatları Kaldırıyoruz', ico: '📝', badge: '+5 OY', pts: 5, eff: 'Atama bekleyenlerden +5 Oy.' },
  { id: 'dortgun', title: '4 Gün Çalışma Haftası', ico: '🏖️', badge: '+6 OY', pts: 6, eff: 'Çalışanlardan +6 Oy.' },
  { id: 'wifi', title: 'Her Parka Bedava Wi-Fi', ico: '📶', badge: '+3 +KART', pts: 3, eff: '+3 Oy ve 1 Vaat kartı çek.', drawVaat: 1 },
  { id: 'tatil_koy', title: 'Emekliye Tatil Köyü', ico: '☀️', badge: '+4 OY', pts: 4, eff: 'Yazlık bölgelerden +4 Oy.' },
  { id: 'enflasyon', title: 'Tek Haneli Enflasyon', ico: '📉', badge: '+6 OY', pts: 6, eff: 'Büyük ekonomik müjde: +6 Oy.' },
  // Yeni 12 Vaat Kartı
  { id: 'kopru', title: 'Boğaza 5. Köprü', ico: '🌉', badge: '+5 OY', pts: 5, eff: 'Dev geçiş garantili köprü: +5 Oy.', tag: 'proje' },
  { id: 'ucak', title: 'Yerli Uçak Pistte!', ico: '✈️', badge: '+6 / -1', pts: 6, eff: 'Test uçuşu: %50 +6 Oy, %50 -1 Oy!', gamble: true, gambleWin: 6, gambleLose: -1, tag: 'proje' },
  { id: 'halk_ekmek', title: 'Her Köşeye Halk Ekmek', ico: '🥖', badge: '+3 OY', pts: 3, eff: 'Mahallelerden sıcak destek: +3 Oy.' },
  { id: 'simit_cay', title: 'Ücretsiz Simit & Çay', ico: '🥯', badge: '+2 +KART', pts: 2, eff: '+2 Oy al ve 1 Vaat kartı daha çek.', drawVaat: 1 },
  { id: 'toki', title: '100 Bin Sosyal Konut', ico: '🏢', badge: '+6 OY', pts: 6, eff: 'Kura heyecanı: +6 Oy (Müteahhit: +8!).', tag: 'proje' },
  { id: 'taseron', title: 'Herkese Kadro Müjdesi', ico: '🪪', badge: '+5 OY', pts: 5, eff: 'Büyük alkış: +5 Oy.' },
  { id: 'eyt', title: 'Sürpriz Erken Emeklilik', ico: '🧓', badge: '+7 OY', pts: 7, eff: 'Tarihi vaat! +7 Oy al, sonraki tur -2 Oy.', debtNext: 2 },
  { id: 'dogalgaz_bulduk', title: 'Denizde Gaz Bulduk!', ico: '🔥', badge: '+5 OY', pts: 5, eff: 'Fatura müjdesi: +5 Oy!' },
  { id: 'stadyum', title: 'Her İlçeye Kapalı Yüzme Havuzu', ico: '🏊', badge: '+4 OY', pts: 4, eff: 'Yaz-kış spor keyfi: +4 Oy.', tag: 'proje' },
  { id: 'kres', title: 'Ücretsiz Kreş & Ulaşım', ico: '🧸', badge: '+4 OY', pts: 4, eff: 'Ailelerden güçlü destek: +4 Oy.' },
  { id: 'atama', title: '100 Bin Öğretmen Ataması', ico: '📚', badge: '+5 OY', pts: 5, eff: 'Eğitim camiası seninle: +5 Oy.' },
  { id: 'otoban', title: 'Tünel & Otoban Açılışı', ico: '🛣️', badge: '+4 ÇAL', pts: 4, eff: '+4 Oy ve sıradaki rakipten 1 Oy çek!', stealNext: 1, tag: 'proje' },
  // Yeni 10 Komik Vaat Kartı
  { id: 'pazartesi_iptal', title: 'Pazartesi Sendromuna Son', ico: '📅', badge: '+5 OY', pts: 5, eff: 'Hafta salıdan başlıyor! Çalışanlardan +5 Oy.' },
  { id: 'baklava', title: 'Bayramda Ücretsiz Ulaşım', ico: '🚌', badge: '+4 OY', pts: 4, eff: 'Otobüs-metro 4 gün bedava: +4 Oy!' },
  { id: 'yaz_tatili', title: 'Okula 5 Ay Yaz Tatili', ico: '🏖️', badge: '+5 OY', pts: 5, eff: 'Öğrenciler sokakta bayram etti: +5 Oy!' },
  { id: 'mangal_alani', title: 'Her Balkona Mangal İzni', ico: '🍖', badge: '+4 OY', pts: 4, eff: 'Komşular kokuyu aldı, oy verdi: +4 Oy!' },
  { id: 'kasko_indirim', title: 'MTV & Kasko Affı', ico: '🚘', badge: '+5 OY', pts: 5, eff: 'Araç sahipleri kornaya bastı: +5 Oy!' },
  { id: 'uzaktan_is', title: 'Pijamayla Mesai Yasası', ico: '🛋️', badge: '+4 +KART', pts: 4, eff: '+4 Oy al ve 1 Kulis kartı çek.', drawKulis: 1 },
  { id: 'ucuz_et', title: 'Et Kuyruğuna Son Projesi', ico: '🥩', badge: '+6 OY', pts: 6, eff: 'Büyük müjde! +6 Oy al ama sonraki tur -2 Oy.', debtNext: 2 },
  { id: 'metrobus', title: 'Metrobüs Koltuk Garantisi', ico: '🚌', badge: '+5 OY', pts: 5, eff: 'Ayakta gitmeye son: +5 Oy!', tag: 'proje' },
  { id: 'dron_kargo', title: 'Drone ile Sıcak Börek', ico: '🚁', badge: '+4 +KART', pts: 4, eff: '+4 Oy ve 1 Vaat kartı daha çek.', drawVaat: 1, tag: 'proje' },
  { id: 'park_yeri', title: 'Her Eve 2 Otopark', ico: '🅿️', badge: '+4 OY', pts: 4, eff: 'Dörtlü yakmaya son: +4 Oy!', tag: 'proje' },
  // Yeni 20 Komik Vaat Kartı (v1.0.18 — Toplam 60 Vaat!)
  { id: 'dugun_altin', title: 'Düğünde Devlet Çeyreği', ico: '🪙', badge: '+5 OY', pts: 5, eff: 'Nikah şahidi biziz, çeyrek bizden: +5 Oy!' },
  { id: 'komsu_gurultu', title: 'Apartman Aidatına Tavan Fiyat', ico: '🏢', badge: '+4 OY', pts: 4, eff: 'Yönetici sürprizine son: +4 Oy!' },
  { id: 'cay_saati', title: 'Öğle Arasını 2 Saat Yaptık', ico: '⏰', badge: '+4 OY', pts: 4, eff: 'Çalışanlardan tam destek: +4 Oy!' },
  { id: 'kargo_geldi', title: 'Evde Yoktunuz Cezası', ico: '📦', badge: '+4 OY', pts: 4, eff: 'Kargocu kapıyı çalmak zorunda: +4 Oy!' },
  { id: 'bedava_lahmacun', title: 'Esnaf Lokantasında Yarı Fiyat', ico: '🍲', badge: '+4 OY', pts: 4, eff: 'Öğle yemeği derdi bitti: +4 Oy!' },
  { id: 'wifi_metro', title: 'Asansörde Çeken İnternet', ico: '📡', badge: '+3 +KART', pts: 3, eff: '+3 Oy al ve 1 Vaat kartı çek.', drawVaat: 1, tag: 'proje' },
  { id: 'berber_zam', title: 'Berber Tıraşı Sabit Fiyat', ico: '💈', badge: '+3 OY', pts: 3, eff: 'Sakal + ense dahil tek fiyat: +3 Oy!' },
  { id: 'avm_klima', title: 'Her Meydana Serinleme Tüneli', ico: '🌬️', badge: '+5 OY', pts: 5, eff: 'Temmuz sıcağına kesin çözüm: +5 Oy!', tag: 'proje' },
  { id: 'sinav_iptal', title: 'Bütünlemeler Kolay Olsun', ico: '📝', badge: '+4 OY', pts: 4, eff: 'Çan eğrisi aşağı çekildi: +4 Oy!' },
  { id: 'kahvalti_paketi', title: 'Yeni Evliye Çeyiz Desteği', ico: '💍', badge: '+4 OY', pts: 4, eff: 'Düğün masraflarına nefes: +4 Oy!' },
  { id: 'klima_kumanda', title: 'Ofis Klima Barış Yasası', ico: '🌡️', badge: '+3 OY', pts: 3, eff: '23 derecede uzlaşma sağlandı: +3 Oy!' },
  { id: 'sokak_kedi', title: 'Her Köşeye Kedi Evi', ico: '🐱', badge: '+4 +KART', pts: 4, eff: '+4 Oy ve 1 Kulis kartı çek.', drawKulis: 1 },
  { id: 'elektrik_fatura', title: 'Kışın Kombi Desteği', ico: '🔥', badge: '+5 OY', pts: 5, eff: '21 dereceden aşağı yok: +5 Oy!' },
  { id: 'tatil_koprusu', title: '3 Günlük Hafta Sonu', ico: '🗓️', badge: '+6 OY', pts: 6, eff: 'Büyük vaat! +6 Oy al, sonraki tur -2 Oy.', debtNext: 2 },
  { id: 'dolmus_para', title: 'Akıllı Dolmuş & Kart Sistemi', ico: '🚐', badge: '+3 OY', pts: 3, eff: 'Bozuk para derdine son: +3 Oy!', tag: 'proje' },
  { id: 'kantin_tost', title: 'Kantinde Ucuz Tost & Ayran', ico: '🥪', badge: '+4 OY', pts: 4, eff: 'Köpüklü ayran garanti: +4 Oy!' },
  { id: 'gece_metro', title: '7/24 Gece Metrosu', ico: '🌙', badge: '+5 OY', pts: 5, eff: 'Son metroyu kaçırmaya son: +5 Oy!', tag: 'proje' },
  { id: 'eski_borc', title: 'KYK Faizine Silgi', ico: '🧽', badge: '+5 OY', pts: 5, eff: 'Mezunların yüzü güldü: +5 Oy!' },
  { id: 'halisaha', title: 'Her Mahalleye Halısaha', ico: '⚽', badge: '+4 OY', pts: 4, eff: 'Kaleci de bizden: +4 Oy!', tag: 'proje' },
  { id: 'komsuluk_yasa', title: 'Ücretsiz Aşure Günü', ico: '🥣', badge: '+3 ÇAL', pts: 3, eff: '+3 Oy ve sıradaki rakipten 1 Oy çek!', stealNext: 1 },
  // Yeni 10 Vaat Kartı (v1.0.45 — Toplam 70!)
  { id: 'kdv_indirim', title: 'Faturada KDV İndirimi', ico: '⚡', badge: '+4 OY', pts: 4, eff: 'Faturalar rahatladı: +4 Oy!' },
  { id: 'oyun_kodu', title: 'Gence Ücretsiz Oyun Kodu', ico: '🎮', badge: '+3 +KART', pts: 3, eff: '+3 Oy al ve 1 ekstra Vaat çek!', drawVaat: 1 },
  { id: 'kentsel_mujde', title: 'Kentsel Dönüşüm Müjdesi', ico: '🏙️', badge: '+4 OY', pts: 4, eff: 'Yeni binalar yükseliyor: +4 Oy!', tag: 'proje' },
  { id: 'emekli_kamp', title: 'Emekliye Yazlık Kampı', ico: '🏖️', badge: '+5 / -1', pts: 5, eff: '+5 Oy al, diğer tüm rakipler -1 Oy!', othersMinus: 1 },
  { id: 'ucretsiz_sinema', title: 'Hafta Sonu Ücretsiz Sinema', ico: '🍿', badge: '+3 OY', pts: 3, eff: 'Salonlar doldu taştı: +3 Oy!' },
  { id: 'gabar_petrol', title: "Gabar'da Petrol Bulundu", ico: '🛢️', badge: '+6 / -1', pts: 6, gamble: true, gambleWin: 6, gambleLose: -1, eff: 'Yazı-Tura: Tura +6 Oy, Yazı -1 Oy!' },
  { id: 'metro_5g', title: 'Metroda Tam Çeken 5G', ico: '📶', badge: '+4 OY', pts: 4, eff: 'Yerin altında bile full sinyal: +4 Oy!', tag: 'proje' },
  { id: 'taksit_affi', title: 'Kredi Kartı Taksit Affı', ico: '🧾', badge: '+5 OY', pts: 5, eff: 'Ekstreler sıfırlandı: +5 Oy!' },
  { id: 'millet_bahcesi', title: 'Her Mahallede Millet Bahçesi', ico: '🌳', badge: '+3 / +1', pts: 3, eff: '+3 Oy al, en gerideki rakip +1 Oy.', giveAll: 1 },
  { id: 'okul_kahvalti', title: 'Sabah Bedava Okul Kahvaltısı', ico: '🏫', badge: '+4 OY', pts: 4, eff: 'Velilerden tam destek: +4 Oy!' },
];

const KULISLER = [
  // İlk 18 kart
  { id: 'sondakika', title: 'Son Dakika Altyazısı!', ico: '📺', badge: 'ANLIK/İPTAL', kind: 'reaction_cancel', eff: 'Bir rakibin oynadığı kartı anında iptal eder!' },
  { id: 'tweet', title: 'Eski Tweetleri Çıktı!', ico: '🐦', badge: '-5 OY', kind: 'target_dmg', dmg: 5, social: true, eff: 'Hedef oyuncu -5 Oy kaybeder.' },
  { id: 'mikrofon', title: 'Mikrofon Açık Kaldı!', ico: '🎙️', badge: '-3 OY', kind: 'target_dmg', dmg: 3, eff: 'Hedef oyuncu -3 Oy kaybeder.' },
  { id: 'anket', title: 'Anket Operasyonu', ico: '📊', badge: '+4 / -4', kind: 'target_swap_shift', eff: 'Hedef oyuncudan 4 Oy alıp kendine eklersin!' },
  { id: 'catlak', title: 'İttifak Çatlağı', ico: '⚡', badge: 'KAOS', kind: 'top2_dmg', eff: 'En yüksek oylu iki oyuncu -2 Oy kaybeder.' },
  { id: 'sise', title: 'Mecliste Su Şişesi!', ico: '🍾', badge: 'KAOS', kind: 'pass_cards', eff: 'Herkes 1 kartı yanındaki oyuncuya verir!' },
  { id: 'sizinti', title: 'Kulis Sızıntısı', ico: '🕵️', badge: 'ÇAL', kind: 'target_steal_card', eff: 'Hedef oyuncudan rastgele 1 kart çalarsın.' },
  { id: 'rtuk', title: 'RTÜK Yayın Yasağı', ico: '🚫', badge: 'ENGEL', kind: 'target_ban_kulis', eff: 'Hedef sonraki tur Kulis kartı oynayamaz.' },
  { id: 'otobus', title: 'Seçim Otobüsü Arızalı', ico: '🚌', badge: 'ENGEL', kind: 'target_ban_vaat', eff: 'Hedef sonraki tur Vaat kartı oynayamaz.' },
  { id: 'pazarlik', title: 'Bakanlık Pazarlığı', ico: '🤝', badge: '+3 / +3', kind: 'target_deal', eff: 'Hedefle ikiniz de +3 Oy alırsınız.' },
  { id: 'troll', title: 'Troll Ordusu Saldırısı', ico: '🤖', badge: 'LİDER -4', kind: 'top_dmg', social: true, eff: 'En yüksek oylu oyuncuya -4 Oy vurur!' },
  { id: 'musahit', title: 'Sandık Müşahidi İtirazı', ico: '📦', badge: 'SAVUNMA', kind: 'reaction_reflect', eff: 'Sana gelen Sabotajı bozup oynayana -2 Oy yansıtır!' },
  { id: 'uyku', title: 'Canlı Yayında Uyudu', ico: '😴', badge: '-3 OY', kind: 'target_dmg', dmg: 3, eff: 'Hedef oyuncu -3 Oy kaybeder.' },
  { id: 'yeni_parti', title: 'Sürpriz Parti Kurdu!', ico: '🆕', badge: 'YENİ EL', kind: 'refresh_hand', eff: 'Elini yenile ve +2 Oy kazan.' },
  { id: 'yagmur', title: 'Mitingde Yağmur', ico: '🌧️', badge: '-3 OY', kind: 'target_dmg', dmg: 3, eff: 'Hedef oyuncunun mitingi dağıldı: -3 Oy.' },
  { id: 'kaset', title: 'Montaj Tartışması', ico: '📼', badge: '3 OY ÇAL', kind: 'target_steal_pts', amt: 3, eff: 'Hedef oyuncudan 3 Oy çalarsın.' },
  { id: 'corba', title: 'Büyükşehir Çorba İkramı', ico: '🥣', badge: '+2 OY', kind: 'soup_all', eff: 'Kendine +2 Oy, diğer herkese +1 Oy ver.' },
  { id: 'gizli_anket', title: 'Gizli Anket Raporu', ico: '📁', badge: '+2 KART', kind: 'draw_two', eff: '1 Vaat ve 1 Kulis kartı çek.' },
  // Yeni 12 Kulis / Sabotaj Kartı (v1.0.5)
  { id: 'imza', title: 'Gece Yarısı Kararnamesi', ico: '📜', badge: 'HEPSİ -2', kind: 'all_others_dmg', dmg: 2, eff: 'Senden başka tüm rakipler -2 Oy kaybeder!' },
  { id: 'diploma', title: 'Diploma Tartışması', ico: '🎓', badge: '-4 OY', kind: 'target_dmg', dmg: 4, eff: 'Hedef oyuncu -4 Oy kaybeder.' },
  { id: 'istifa', title: 'Sürpriz İstifa Mektubu', ico: '✉️', badge: 'LİDER -5', kind: 'top_dmg_5', eff: 'Zirvedeki lidere -5 Oy şoku!' },
  { id: 'drone', title: 'Mitingde Drone Sayımı', ico: '🛸', badge: '-3 OY', kind: 'target_dmg', dmg: 3, eff: 'Alan boş çıktı! Hedef -3 Oy.' },
  { id: 'vergi', title: 'Özel İletişim Vergisi', ico: '🧾', badge: '3 OY ÇAL', kind: 'target_steal_pts', amt: 3, eff: 'Hedef oyuncudan 3 Oy kesip kendine al.' },
  { id: 'manset', title: 'Manşetten Gönderme', ico: '📰', badge: '-4 OY', kind: 'target_dmg', dmg: 4, eff: 'Sabah gazetesi bombası: Hedef -4 Oy.' },
  { id: 'secmen_kaydi', title: 'Hayalet Seçmen İddiası', ico: '👻', badge: 'KAOS', kind: 'top2_dmg', eff: 'En yüksek oylu iki lider -2 Oy kaybeder.' },
  { id: 'transfer', title: 'Sürpriz Vekil Transferi', ico: '🔄', badge: '5 OY ÇAL', kind: 'target_steal_pts', amt: 5, eff: 'Büyük transfer! Hedeften 5 Oy kap.' },
  { id: 'ses_kis', title: 'Kürsüde Ses Kesildi', ico: '🔇', badge: 'ENGEL', kind: 'target_ban_vaat', eff: 'Hedef sonraki tur Vaat oynayamaz.' },
  { id: 'tutanak', title: 'Islak İmzalı Tutanak', ico: '✅', badge: '+3 OY', kind: 'self_boost', amt: 3, eff: 'Oyların garanti altına alındı: +3 Oy!' },
  { id: 'ittifak_davet', title: 'Altılı Masa Daveti', ico: '🪑', badge: '+3 / +3', kind: 'target_deal', amt: 3, eff: 'Hedefle ikiniz de +3 Oy kazanırsınız.' },
  { id: 'yorumcu', title: 'TV Yorumcusu Övdü', ico: '📺', badge: '+2 +KART', kind: 'self_boost_draw', amt: 2, eff: '+2 Oy kazan ve 1 ekstra Vaat çek!' },
  // Yeni 10 Komik Kulis / Sabotaj Kartı (v1.0.11)
  { id: 'cay_dokuldu', title: 'Canlı Yayında Çay Döküldü', ico: '☕', badge: '-2 OY', kind: 'target_dmg', dmg: 2, eff: 'Evraklar ıslandı! Hedef -2 Oy.' },
  { id: 'yanlis_il', title: 'Yanlış İl Adını Söyledi', ico: '🗺️', badge: '-4 OY', kind: 'target_dmg', dmg: 4, eff: '“Hoş geldiniz...” gafı! Hedef -4 Oy.' },
  { id: 'fotomontaj', title: 'Kötü Photoshop Mitingi', ico: '🖼️', badge: '-3 OY', kind: 'target_dmg', dmg: 3, eff: 'Klonlanmış kalabalık yakalandı: -3 Oy.' },
  { id: 'kulaklik', title: 'Prompter Bozuldu!', ico: '📟', badge: '-3 OY', kind: 'target_dmg', dmg: 3, eff: '5 saniye sessizlik... Hedef -3 Oy.' },
  { id: 'whatsapp_sizmasi', title: 'Grup Mesajı Yanlış Gitti', ico: '💬', badge: 'ÇAL', kind: 'target_steal_card', eff: 'Hedeften rastgele 1 kart kap!' },
  { id: 'taksici', title: 'Taksici Röportajda Gömdü', ico: '🚕', badge: '-3 OY', kind: 'target_dmg', dmg: 3, eff: '“Abi bu iş böyle olmaz” dedi: -3 Oy.' },
  { id: 'kuyruk_krizi', title: 'Eski Kuyruk Fotoğrafı', ico: '📸', badge: 'LİDER -3', kind: 'top_dmg_3', eff: 'Zirvedeki lidere -3 Oy nostalji şoku!' },
  { id: 'yeni_logo', title: 'Logo Değiştirdik', ico: '🎨', badge: '+2 OY', kind: 'self_boost', amt: 2, eff: 'Yeni imaj tuttu: +2 Oy!' },
  { id: 'eski_video', title: '2009 Röportajı Hortladı', ico: '📼', badge: '-4 OY', kind: 'target_dmg', dmg: 4, social: true, eff: 'Kendi sözleriyle vuruldu: -4 Oy.' },
  { id: 'anket_cicek', title: 'Sokak Röportajı Şoku', ico: '🎤', badge: '2 OY ÇAL', kind: 'target_steal_pts', amt: 2, eff: 'Hedeften 2 Oy çekip kendine al!' },
  // Yeni 20 Komik Kulis / Sabotaj Kartı (v1.0.18 — Toplam 60 Kulis!)
  { id: 'ses_ekosu', title: 'Zoom’da Ses Açık Kaldı', ico: '💻', badge: '-3 OY', kind: 'target_dmg', dmg: 3, social: true, eff: '“Hocam sesiniz geliyor mu?” gafı: -3 Oy!' },
  { id: 'otobus_kacti', title: 'Miting Otobüsü Yanlış İl', ico: '🧭', badge: '-4 OY', kind: 'target_dmg', dmg: 4, eff: 'Navigasyon şaşırdı! Hedef -4 Oy.' },
  { id: 'mikrofon_dustu', title: 'Kürsü Mikrofonu Düştü', ico: '🎤', badge: '-2 OY', kind: 'target_dmg', dmg: 2, eff: 'Canlı yayında çınlama: Hedef -2 Oy.' },
  { id: 'yanlis_slayt', title: 'Yanlış Sunum Açıldı!', ico: '📊', badge: '-3 OY', kind: 'target_dmg', dmg: 3, eff: 'Ekranda tatil fotoları çıktı: -3 Oy!' },
  { id: 'bot_takipci', title: 'Sahte Takipçi İfşası', ico: '🤖', badge: 'LİDER -3', kind: 'top_dmg_3', social: true, eff: 'Liderin takipçileri bot çıktı: -3 Oy!' },
  { id: 'kapi_kilit', title: 'Balkon Kapısı Kilitlendi', ico: '🔐', badge: 'ENGEL', kind: 'target_ban_vaat', eff: 'Hedef sonraki tur Vaat oynayamaz!' },
  { id: 'stajyer_tweet', title: 'Stajyer Yanlış Hesap', ico: '😅', badge: '-4 OY', kind: 'target_dmg', dmg: 4, social: true, eff: '“Hesabımız hacklendi” bahanesi: -4 Oy.' },
  { id: 'bozuk_klima', title: 'Stüdyoda Klima Bozuldu', ico: '🥵', badge: '-2 OY', kind: 'target_dmg', dmg: 2, eff: 'Alnında terler aktı: Hedef -2 Oy.' },
  { id: 'cay_seker', title: 'Şekersiz Çay Krizi', ico: '🍵', badge: 'HEPSİ -1', kind: 'all_others_dmg', dmg: 1, eff: 'Stres arttı! Diğer herkes -1 Oy.' },
  { id: 'sira_kavgasi', title: 'Protokol Koltuğu Krizi', ico: '🪑', badge: 'KAOS', kind: 'top2_dmg', eff: 'İlk sıradaki iki lider -2 Oy kaybetti!' },
  { id: 'yazi_tura_gaf', title: 'Canlıda Dil Sürçmesi', ico: '👅', badge: '-3 OY', kind: 'target_dmg', dmg: 3, eff: 'Caps oldu, 2 milyon izlendi: -3 Oy.' },
  { id: 'korsan_yayin', title: 'Yayın Kesildi Reklama', ico: '📺', badge: 'ENGEL', kind: 'target_ban_kulis', eff: 'Hedef sonraki tur Kulis oynayamaz!' },
  { id: 'bos_sandik', title: 'Mitingde 12 Kişi Vardı', ico: '🪑', badge: '-4 OY', kind: 'target_dmg', dmg: 4, eff: 'Kuş bakışı yakalandı: -4 Oy!' },
  { id: 'tost_krizi', title: 'Kuliste Tost Kavgası', ico: '🥪', badge: 'ÇAL', kind: 'target_steal_card', eff: 'Karışıklıkta hedeften 1 kart çal!' },
  { id: 'gizli_kayit', title: 'Asansör Kaydı Sızdı', ico: '🛗', badge: '3 OY ÇAL', kind: 'target_steal_pts', amt: 3, eff: 'Hedeften 3 Oy kendine çek!' },
  { id: 'fiyat_etiket', title: 'Market Fişi Viral Oldu', ico: '🧾', badge: 'LİDER -3', kind: 'top_dmg_3', eff: 'Ekonomi soruldu, lider -3 Oy!' },
  { id: 'sahte_anket', title: 'Kendi Kendine Birinci', ico: '📈', badge: '+2 OY', kind: 'self_boost', amt: 2, eff: '“Bizim ankette öndeyiz”: +2 Oy!' },
  { id: 'uzak_komsu', title: 'Akraba Açıklaması Şoku', ico: '🧓', badge: '-3 OY', kind: 'target_dmg', dmg: 3, eff: 'Amcası canlıya bağlandı: -3 Oy!' },
  { id: 'logo_calinti', title: 'Slogan Çalıntı Çıktı', ico: '©️', badge: '-3 OY', kind: 'target_dmg', dmg: 3, eff: '2012 afişiyle aynıymış: -3 Oy!' },
  { id: 'surpriz_destek', title: 'Ünlü Berber Destekledi', ico: '✂️', badge: '+2 +KART', kind: 'self_boost_draw', amt: 2, eff: '+2 Oy ve 1 ekstra Vaat çek!' },
  // Yeni 10 Kulis Kartı (v1.0.45 — Toplam 70!)
  { id: 'miting_elektrik', title: 'Mitingde Elektrik Gitti!', ico: '🔌', badge: '-3 OY', kind: 'target_dmg', dmg: 3, eff: 'Karanlıkta kaldı: Hedef -3 Oy!' },
  { id: 'reyting_coktu', title: 'Canlı Yayında Reyting Çöktü', ico: '📺', badge: 'LİDER -4', kind: 'top_dmg', eff: 'Zirvedeki lidere -4 Oy şoku!' },
  { id: 'otel_faturasi', title: 'Otel Faturası Sızdı!', ico: '🧾', badge: '±3 OY', kind: 'target_steal_pts', amt: 3, eff: 'Hedeften 3 Oy alıp kendine ekle!' },
  { id: 'gizli_fis', title: 'Gizli Kaset Değil, Fiş Çıktı', ico: '💼', badge: 'ÇAL', kind: 'target_steal_card', eff: 'Hedeften rastgele 1 kart çal!' },
  { id: 'ysk_uyari', title: 'Yüksek Seçim Uyarısı!', ico: '📢', badge: 'VAAT YASAK', kind: 'target_ban_vaat', eff: 'Hedef sonraki tur Vaat oynayamaz!' },
  { id: 'danisman_itiraf', title: 'Eski Danışman İtirafı!', ico: '🐍', badge: '-4 OY', kind: 'target_dmg', dmg: 4, eff: 'Açıklama ortalığı karıştırdı: -4 Oy!' },
  { id: 'sarki_telif', title: 'Seçim Şarkısı Telif Yedi', ico: '🥁', badge: 'İLK 2 -2', kind: 'top2_dmg', dmg: 2, eff: 'İlk sıradaki 2 lider -2 Oy kaybeder!' },
  { id: 'konfeti_patladi', title: 'Konfeti Makinesi Patladı', ico: '💨', badge: 'HEPSİ -1', kind: 'all_others_dmg', dmg: 1, eff: 'Sahne duman altı: Diğer herkes -1 Oy!' },
  { id: 'etiket_sovu', title: 'Fiyat Etiketi Şovu Tutmadı', ico: '🏷️', badge: '+2 +KART', kind: 'target_steal_pts_draw', amt: 2, eff: 'Hedeften 2 Oy çal + 1 Vaat çek!' },
  { id: 'whatsapp_sizmasi_yeni', title: 'İttifaktan Sızan WhatsApp Grubu', ico: '🤫', badge: 'KULİS YASAK', kind: 'target_ban_kulis', eff: 'Hedef sonraki tur Kulis oynayamaz!' },
];

const GUNDEMLER = [
  { id: 'dolar', title: 'Dolar Kuru Rekor Kırdı!', ico: '💵', eff: 'Herkes -3 Oy (Teknokrat: -1, Fenomen: etkilenmez).', type: 'dolar' },
  { id: 'yasak', title: 'Seçim Yasakları Başladı!', ico: '🤐', eff: 'Bu tur Kulis kartı oynanamaz. Sadece Vaat!', type: 'no_kulis' },
  { id: 'tv', title: 'Canlı TV Tartışma Programı!', ico: '🎙️', eff: 'Rastgele en ikna edici lider (+4 Oy) seçildi!', type: 'tv' },
  { id: 'elektrik', title: 'Sandıkta Elektrikler Kesildi!', ico: '🕯️', eff: 'Herkes 1 kartı yanındaki oyuncuya devreder.', type: 'blackout' },
  { id: 'bayram', title: '9 Günlük Bayram Tatili!', ico: '🏝️', eff: 'Bu tur Vaat kartları yarı puan (aşağı yuvarla) verir.', type: 'half_vaat' },
  { id: 'erken', title: 'Erken Seçim Kararı!', ico: '⏰', eff: 'Seçim ateşlendi! Bu tur oynanan her Vaat kartı +1 ekstra Oy verir.', type: 'early_boost' },
  { id: 'sosyal', title: 'Sosyal Medya Çöktü!', ico: '🌐', eff: 'Bu tur Tweet/Troll kartları etkisizdir.', type: 'no_social' },
  { id: 'sahlandi', title: 'Ekonomi Şahlandı (!)', ico: '🚀', eff: 'Herkes +2 Oy! En düşük puanlı +5 Oy alır.', type: 'boom' },
  { id: 'af', title: 'Büyük Af & Barış Paketi', ico: '🕊️', eff: 'Baraj Altındaki (0 puan) herkes 10 Oy olur!', type: 'amnesty' },
  // Yeni 6 Gündem Kartı (v1.0.5)
  { id: 'deprem_tatbikat', title: 'Geniş Katılımlı Miting!', ico: '🏟️', eff: 'Herkes heyecanlandı: Tüm oyuncular +1 Oy!', type: 'all_plus_1' },
  { id: 'benzin', title: 'Akaryakıta Zam Geldi!', ico: '⛽', eff: 'Seçim otobüsleri pahalılandı! Herkes -2 Oy.', type: 'fuel_loss' },
  { id: 'anket_sok', title: 'Anketler Şaşırttı!', ico: '📈', eff: 'En düşük oylu oyuncu sürpriz çıkış yaptı: +4 Oy!', type: 'underdog' },
  { id: 'kulis_acik', title: 'Kulisler Kaynıyor!', ico: '🔥', eff: 'Herkes desteden 1 ekstra Kulis kartı çekti!', type: 'free_kulis' },
  { id: 'vaat_yagmuru', title: 'Vaat Yağmuru!', ico: '🌧️', eff: 'Herkes desteden 1 ekstra Vaat kartı çekti!', type: 'free_vaat' },
  { id: 'derbi', title: 'Derbi Akşamı!', ico: '⚽', eff: 'Herkes maç izliyor; lider oyuncu -2 Oy kaybetti.', type: 'leader_drop' },
  // Yeni 5 Komik Gündem Kartı (v1.0.11)
  { id: 'kar_tatili', title: 'Ani Kar Tatili!', ico: '❄️', eff: 'Herkes evde sıcak çay içiyor: Tüm oyuncular +1 Oy!', type: 'all_plus_1' },
  { id: 'yaz_saati', title: 'Saatler İleri Alınmadı', ico: '🕰️', eff: 'Herkes uykusuz kaldı! Lider -2 Oy kaybetti.', type: 'leader_drop' },
  { id: 'influencer', title: 'Ünlü Yorumcu Paylaştı', ico: '🌟', eff: 'En düşük oylu oyuncu viral oldu: +4 Oy!', type: 'underdog' },
  { id: 'simit_zam', title: 'Simite Zam Geldi!', ico: '🥯', eff: 'Kahvaltı krizi! Herkes -2 Oy (Teknokrat -1).', type: 'fuel_loss' },
  { id: 'kisa_secim', title: 'Anket Patlaması!', ico: '📊', eff: 'Herkes heyecandan 1 ekstra Kulis kartı çekti!', type: 'free_kulis' },
  // Yeni 10 Komik Gündem Kartı (v1.0.18 — Toplam 30 Gündem!)
  { id: 'cay_zam', title: 'Çay Bardağına Zam!', ico: '🫖', eff: 'Kahvehaneler karıştı! Herkes -2 Oy (Teknokrat -1).', type: 'fuel_loss' },
  { id: 'dolu_yagdi', title: 'Arabaları Halıyla Örttük', ico: '🧊', eff: 'Dolu uyarısı! Herkes 1 kartı yanındakine devreder.', type: 'blackout' },
  { id: 'avrupa_mac', title: 'Milli Maç Galibiyeti!', ico: '🇹🇷', eff: 'Herkes sokakta kutluyor: Tüm oyuncular +1 Oy!', type: 'all_plus_1' },
  { id: 'yeni_meme', title: 'Viral Dans Videosu!', ico: '🕺', eff: 'En düşük oylu oyuncu bir anda trend oldu: +4 Oy!', type: 'underdog' },
  { id: 'sıcak_hava', title: 'Asfalt Eridi!', ico: '☀️', eff: 'Kimse mitinge çıkmıyor! Vaat kartları yarı puan.', type: 'half_vaat' },
  { id: 'youtube_yayin', title: '3 Saatlik YouTube Yayını', ico: '▶️', eff: 'Rastgele bir aday harika konuştu: +4 Oy!', type: 'tv' },
  { id: 'internet_yavas', title: 'Kablo Koptu, Ağ Yavaş!', ico: '🐢', eff: 'Sosyal medya ve Tweet kartları bu tur çalışmaz.', type: 'no_social' },
  { id: 'sepet_indirim', title: 'Büyük Zincir İndirimi!', ico: '🛒', eff: 'Herkes +2 Oy! En gerideki +5 Oy alır.', type: 'boom' },
  { id: 'karar_gece', title: 'Sabah Karar Değişti', ico: '🌅', eff: 'Herkes desteden 1 ekstra Vaat kartı çekti!', type: 'free_vaat' },
  { id: 'final_duello', title: 'Seçim Yasağına 2 Saat!', ico: '⏳', eff: 'Bu tur Kulis yasak! Sadece Vaat oynanabilir.', type: 'no_kulis' },
];

const TURN_MS = 30000;
const TURN_LOCK_MS = 2500;
const ROUND_LOCK_MS = 3800;
const INTRO_LOCK_MS = 19000;
const BOT_STEP_MS = 2500;
const REACT_MS = 2500;

function randInt(max) {
  const buf = new Uint32Array(1);
  crypto.getRandomValues(buf);
  return buf[0] % max;
}

function shuffle(arr) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = randInt(i + 1);
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function uid() {
  return crypto.randomUUID ? crypto.randomUUID().slice(0, 8) : Math.random().toString(36).slice(2, 10);
}

function makeDeck(template, type) {
  const cards = [];
  template.forEach((c) => cards.push({ ...c, type, uid: uid() }));
  // Kulis destesinde bloklama/tepki kartlarını dengeli artır (her oyunda aksiyon olsun!)
  if (type === 'kulis') {
    const cancel = template.find((c) => c.id === 'sondakika');
    const reflect = template.find((c) => c.id === 'musahit');
    if (cancel) { cards.push({ ...cancel, type, uid: uid() }, { ...cancel, type, uid: uid() }); }
    if (reflect) { cards.push({ ...reflect, type, uid: uid() }); }
  }
  return shuffle(cards);
}

// ============ DURABLE OBJECT: GAME ROOM ============
export class GameRoom extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    this.state = null;
    this.ctx.blockConcurrencyWhile(async () => {
      this.ctx.storage.sql.exec(`
        CREATE TABLE IF NOT EXISTS room_state (
          id INTEGER PRIMARY KEY CHECK (id = 1),
          json TEXT NOT NULL
        )
      `);
      this.ctx.storage.sql.exec(`
        CREATE TABLE IF NOT EXISTS public_rooms (
          code TEXT PRIMARY KEY,
          json TEXT NOT NULL,
          updated_at INTEGER NOT NULL
        )
      `);
      const row = this.ctx.storage.sql.exec("SELECT json FROM room_state WHERE id = 1").toArray();
      if (row.length > 0) {
        try { this.state = JSON.parse(row[0].json); } catch (_) { this.state = null; }
      }
    });
  }

  save() {
    this.ctx.storage.sql.exec(
      "INSERT INTO room_state (id, json) VALUES (1, ?) ON CONFLICT(id) DO UPDATE SET json = excluded.json",
      JSON.stringify(this.state)
    );
  }

  async scheduleNextAlarm() {
    const s = this.state;
    if (!s) return;

    // --- İNTERAKTİF ZAR ATMA AŞAMASI ---
    if (s.phase === "dice" && s.diceState) {
      const pendingPlayers = (s.diceState.pendingIds || [])
        .map((id) => s.players.find((p) => p.id === id))
        .filter(Boolean);
      if (pendingPlayers.length === 0) {
        await this.ctx.storage.deleteAlarm();
        return;
      }
      const hasPendingBot = pendingPlayers.some((p) => p.isBot);
      const when = hasPendingBot ? Date.now() + 1800 : (s.diceState.deadline || Date.now() + 20000);
      await this.ctx.storage.setAlarm(when);
      return;
    }

    // --- LİDER KÜRSÜ SEÇİMİ AŞAMASI (30s) ---
    if (s.phase === "leader_draft" && s.leaderDraft) {
      const ld = s.leaderDraft;
      const curId = ld.order[ld.turnIdx];
      const curPl = s.players.find((p) => p.id === curId);
      if (!curPl) {
        await this.ctx.storage.deleteAlarm();
        return;
      }
      const when = curPl.isBot ? Date.now() + 900 : (ld.deadline || Date.now() + 30000);
      await this.ctx.storage.setAlarm(when);
      return;
    }

    // --- ANLIK TEPKİ KARTI (5s OTOMATİK GEÇİŞ) ---
    if (s.phase === "playing" && s.pendingReaction) {
      s.turnDeadline = null;
      s.botActionAt = null;
      if (!s.pendingReaction.deadline) s.pendingReaction.deadline = Date.now() + REACT_MS;
      await this.ctx.storage.setAlarm(s.pendingReaction.deadline);
      return;
    }

    if (s.phase !== "playing") {
      if (s) {
        s.turnDeadline = null;
        s.botActionAt = null;
      }
      await this.ctx.storage.deleteAlarm();
      return;
    }
    const cur = s.players[s.currentIdx];
    if (!cur) return;

    if (cur.isBot) {
      const when = Math.max(s.actionUnlockAt || 0, Date.now()) + BOT_STEP_MS;
      s.botActionAt = when;
      s.turnDeadline = null;
      await this.ctx.storage.setAlarm(when);
    } else {
      const lockMs = Math.max(0, (s.actionUnlockAt || 0) - Date.now());
      const deadline = Date.now() + lockMs + TURN_MS;
      s.turnDeadline = deadline;
      s.botActionAt = null;
      await this.ctx.storage.setAlarm(deadline);
    }
  }

  async alarm() {
    const s = this.state;
    if (!s) return;

    // --- İNTERAKTİF ZAR ATMA: BOT & ZAMAN AŞIMI ---
    if (s.phase === "dice" && s.diceState) {
      const pendingIds = s.diceState.pendingIds || [];
      const pendingBot = pendingIds.map((id) => s.players.find((p) => p.id === id)).find((p) => p && p.isBot);
      if (pendingBot) {
        this.recordDiceRoll(pendingBot.id);
        await this.scheduleNextAlarm();
        this.save();
        this.broadcast();
        return;
      }
      // Süre dolduysa kalan oyunculara otomatik zar at
      if (s.diceState.deadline && Date.now() + 100 >= s.diceState.deadline) {
        [...pendingIds].forEach((id) => this.recordDiceRoll(id));
        await this.scheduleNextAlarm();
        this.save();
        this.broadcast();
        return;
      }
      await this.scheduleNextAlarm();
      return;
    }

    // --- LİDER KÜRSÜ SEÇİMİ: BOT & ZAMAN AŞIMI ---
    if (s.phase === "leader_draft" && s.leaderDraft) {
      const ld = s.leaderDraft;
      const curId = ld.order[ld.turnIdx];
      const curPl = s.players.find((p) => p.id === curId);
      if (curPl && curPl.isBot) {
        const taken = new Set(Object.values(ld.picks));
        const avail = LEADERS.filter((l) => !taken.has(l.id));
        const pick = avail[randInt(avail.length)] || LEADERS[0];
        this.recordLeaderPick(curPl.id, pick.id);
        await this.scheduleNextAlarm();
        this.save();
        this.broadcast();
        return;
      }
      if (ld.deadline && Date.now() + 100 >= ld.deadline && curPl) {
        const taken = new Set(Object.values(ld.picks));
        const avail = shuffle(LEADERS.filter((l) => !taken.has(l.id)));
        const pick = avail[0] || LEADERS[randInt(LEADERS.length)];
        this.recordLeaderPick(curPl.id, pick.id);
        await this.scheduleNextAlarm();
        this.save();
        this.broadcast();
        return;
      }
      await this.scheduleNextAlarm();
      return;
    }

    // --- ANLIK TEPKİ SÜRESİ DOLDUYSA OTOMATİK GEÇ & OYUN DEVAM ETSİN ---
    if (s.phase === "playing" && s.pendingReaction) {
      const pr = s.pendingReaction;
      if (pr.deadline && Date.now() + 100 >= pr.deadline) {
        const reactor = s.players[pr.reactorIdx];
        if (reactor) {
          this.resolveReaction(reactor.id, false);
        } else {
          s.pendingReaction = null;
        }
        await this.scheduleNextAlarm();
        this.save();
        this.broadcast();
        return;
      }
      await this.scheduleNextAlarm();
      return;
    }

    if (s.phase !== "playing") return;
    const cur = s.players[s.currentIdx];
    if (!cur) return;

    // --- BOT HAMLESİ (adım adım, insan sırası asla ezilmez!) ---
    if (cur.isBot) {
      if (s.botActionAt && Date.now() + 80 < s.botActionAt) {
        await this.ctx.storage.setAlarm(s.botActionAt);
        return;
      }
      if (s.movesUsed >= (cur.maxMoves || 2)) {
        this.endTurn();
      } else {
        // Bot tur başı pasif etkisini kendi hamlesinde uygula (insan kartıyla karışmasın!)
        if (s.movesUsed === 0 && !cur._turnStartDone) {
          cur._turnStartDone = true;
          this.onTurnStartEffects();
          if (s.phase !== "playing") { await this.scheduleNextAlarm(); this.save(); this.broadcast(); return; }
        }
        const playable = cur.hand.filter((c) => this.canPlayCard(cur, c));
        if (playable.length === 0) {
          if (s.movesUsed === 0) {
            cur.hand.push(this.drawCard('vaat'));
            this.addLog(`🤖 ${cur.name} pas geçti (+1 kart).`);
            this.setLastEvent('🃏', 'PAS GEÇTİ', `${cur.name} hamle yapmayıp +1 kart çekti.`, 'gundem', cur.name, null, { cardId: 'ev_pass', deltaText: '+1 KART', soundKey: 'ev_pass' });
          }
          this.endTurn();
        } else {
          const pick = playable[Math.floor(Math.random() * playable.length)];
          let targetId = null;
          if (pick.kind?.startsWith('target_')) {
            const others = s.players.filter((p) => p.id !== cur.id).sort((a, b) => b.score - a.score);
            targetId = others[0]?.id || null;
          }
          this.attemptPlayCard(s.currentIdx, pick.uid, targetId);
          if (s.phase === "playing" && !s.pendingReaction && s.movesUsed >= (cur.maxMoves || 2)) {
            this.endTurn();
          }
        }
      }
      await this.scheduleNextAlarm();
      this.save();
      this.broadcast();
      return;
    }

    // --- İNSAN SÜRE DOLUMU (30 saniye) ---
    if (s.turnDeadline && Date.now() + 100 < s.turnDeadline) {
      await this.ctx.storage.setAlarm(s.turnDeadline);
      return;
    }
    this.addLog(`⏱️ ${cur.name}'nın 30 saniyesi doldu, sıra geçti!`);
    this.setLastEvent('⏱️', 'SÜRE DOLDU!', `${cur.name} 30 saniyede hamle yapmadı, sıra sonraki oyuncuya geçti.`, 'gundem', cur.name, cur.avatar || null, { cardId: 'ev_timeout', soundKey: 'ev_timeout', deltaText: 'SÜRE BİTTİ' });
    this.endTurn();
    await this.scheduleNextAlarm();
    this.save();
    this.broadcast();
  }

  ensureState(roomCode) {
    if (!this.state) {
      this.state = {
        code: roomCode || "0000",
        phase: "lobby",
        hostId: null,
        round: 1,
        currentIdx: 0,
        movesUsed: 0,
        passed: false,
        targetPts: 50,
        mode: 'classic',
        leaderMode: 'random',
        visibility: 'private',
        alliances: [],
        allyRequest: null,
        pollSnapshot: null,
        roundStartScores: {},
        awards: [],
        diceData: null,
        turnDeadline: null,
        actionUnlockAt: null,
        botActionAt: null,
        roundBanner: null,
        gundem: null,
        gundemDeck: [],
        vaatDeck: [],
        kulisDeck: [],
        logs: [],
        ticker: "Oda kuruldu, oyuncular bekleniyor...",
        players: [],
        pendingReaction: null,
        winnerId: null,
        lastEvent: null,
        eventSeq: 0,
        recentEvents: [],
      };
      this.save();
    }
  }

  async syncPublicRegistry() {
    const s = this.state;
    if (!s || !s.code || s.code === "__PUBLIC_LOBBY__") return;
    try {
      const lobbyStub = this.env.GAME_ROOM.getByName("__PUBLIC_LOBBY__");
      const humans = (s.players || []).filter((p) => !p.isBot);
      const shouldList = s.visibility === 'public' && s.phase === 'lobby' && humans.length > 0 && (s.players || []).length < 8;
      if (shouldList) {
        const host = s.players.find((p) => p.id === s.hostId) || humans[0];
        const info = {
          code: s.code,
          hostName: host?.name || 'Oyuncu',
          playerCount: s.players.length,
          maxPlayers: 8,
          mode: s.mode || 'classic',
          leaderMode: s.leaderMode || 'random',
          targetPts: this.currentGoal(),
          updatedAt: Date.now(),
        };
        await lobbyStub.fetch("https://internal/internal/public-rooms/upsert", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify(info),
        });
      } else {
        await lobbyStub.fetch("https://internal/internal/public-rooms/remove", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ code: s.code }),
        });
      }
    } catch (_) {}
  }

  async fetch(request) {
    const url = new URL(request.url);
    if (url.pathname === "/internal/public-rooms" && request.method === "GET") {
      const cutoff = Date.now() - 2 * 3600 * 1000;
      this.ctx.storage.sql.exec("DELETE FROM public_rooms WHERE updated_at < ?", cutoff);
      const rows = this.ctx.storage.sql.exec("SELECT json FROM public_rooms ORDER BY updated_at DESC LIMIT 40").toArray();
      const rooms = [];
      for (const r of rows) {
        try { rooms.push(JSON.parse(r.json)); } catch (_) {}
      }
      return Response.json({ rooms });
    }
    if (url.pathname === "/internal/public-rooms/upsert" && request.method === "POST") {
      try {
        const info = await request.json();
        if (info && info.code) {
          this.ctx.storage.sql.exec(
            "INSERT INTO public_rooms (code, json, updated_at) VALUES (?, ?, ?) ON CONFLICT(code) DO UPDATE SET json = excluded.json, updated_at = excluded.updated_at",
            String(info.code).toUpperCase(),
            JSON.stringify(info),
            Date.now()
          );
        }
      } catch (_) {}
      return Response.json({ ok: true });
    }
    if (url.pathname === "/internal/public-rooms/remove" && request.method === "POST") {
      try {
        const body = await request.json();
        if (body && body.code) {
          this.ctx.storage.sql.exec("DELETE FROM public_rooms WHERE code = ?", String(body.code).toUpperCase());
        }
      } catch (_) {}
      return Response.json({ ok: true });
    }

    const roomCode = (url.pathname.split("/").pop() || "0000").toUpperCase();
    this.ensureState(roomCode);

    if (request.headers.get("Upgrade") !== "websocket") {
      return Response.json({
        code: this.state.code,
        phase: this.state.phase,
        playerCount: this.state.players.length,
      });
    }

    const pair = new WebSocketPair();
    const [client, server] = Object.values(pair);
    this.ctx.acceptWebSocket(server);
    return new Response(null, { status: 101, webSocket: client });
  }

  getConnectedPlayerIds() {
    const set = new Set();
    for (const ws of this.ctx.getWebSockets()) {
      const att = ws.deserializeAttachment();
      if (att && att.playerId) set.add(att.playerId);
    }
    return set;
  }

  viewFor(playerId) {
    const s = this.state;
    const onlineSet = this.getConnectedPlayerIds();
    const players = s.players.map((p, idx) => ({
      id: p.id,
      name: p.name,
      avatar: p.avatar || null,
      isBot: !!p.isBot,
      online: p.isBot ? true : onlineSet.has(p.id),
      score: (p.hiddenScore && p.id !== playerId && s.phase === 'playing') ? null : p.score,
      hiddenScore: !!p.hiddenScore,
      leader: p.leader,
      handCount: p.hand.length,
      banKulis: !!p.banKulis,
      banVaat: !!p.banVaat,
      joker: p.id === playerId ? p.joker : undefined,
      jokerUsed: !!p.jokerUsed,
      mission: p.id === playerId ? p.mission : undefined,
      missionProg: p.id === playerId ? (p.missionProg || 0) : undefined,
      missionDone: p.id === playerId ? !!p.missionDone : undefined,
      allyId: this.getAllyId(p.id),
      activeDoubleVaat: !!p.activeDoubleVaat,
      activeDoubleDmg: !!p.activeDoubleDmg,
      activeShield: !!p.activeShield,
      activeMirror: !!p.activeMirror,
      maxMoves: p.maxMoves || 2,
      isHost: p.id === s.hostId,
      isCurrent: idx === s.currentIdx,
      hand: p.id === playerId ? p.hand : undefined,
    }));

    const pr = s.pendingReaction
      ? {
          actorName: s.players[s.pendingReaction.actorIdx]?.name,
          cardTitle: s.pendingReaction.card.title,
          cardIco: s.pendingReaction.card.ico,
          reactorId: s.players[s.pendingReaction.reactorIdx]?.id,
          reactorName: s.players[s.pendingReaction.reactorIdx]?.name,
          reactCardTitle: s.pendingReaction.reactCardTitle,
          deadline: s.pendingReaction.deadline || null,
        }
      : null;

    return {
      code: s.code,
      phase: s.phase,
      hostId: s.hostId,
      round: s.round,
      currentIdx: s.currentIdx,
      currentPlayerId: s.players[s.currentIdx]?.id || null,
      movesUsed: s.movesUsed,
      passed: s.passed,
      targetPts: this.currentGoal(),
      mode: s.mode || 'classic',
      leaderMode: s.leaderMode || 'random',
      visibility: s.visibility || 'private',
      leaderDraft: s.leaderDraft || null,
      leadersCatalog: LEADERS,
      alliances: s.alliances || [],
      allyRequest: s.allyRequest || null,
      pollSnapshot: s.pollSnapshot || null,
      awards: s.awards || [],
      rematchVotes: s.rematchVotes || [],
      diceData: s.diceData || null,
      diceState: s.diceState || null,
      turnDeadline: s.turnDeadline,
      actionUnlockAt: s.actionUnlockAt || null,
      serverNow: Date.now(),
      roundBanner: s.roundBanner,
      gundem: s.gundem,
      logs: s.logs,
      ticker: s.ticker,
      players,
      pendingReaction: pr,
      winnerId: s.winnerId,
      lastEvent: s.lastEvent,
      recentEvents: s.recentEvents || [],
      meId: playerId,
    };
  }

  broadcast() {
    for (const ws of this.ctx.getWebSockets()) {
      try {
        const att = ws.deserializeAttachment();
        const pid = att?.playerId || null;
        ws.send(JSON.stringify({ type: "state", state: this.viewFor(pid) }));
      } catch (_) {}
    }
  }

  sendError(ws, message) {
    try { ws.send(JSON.stringify({ type: "error", message })); } catch (_) {}
  }

  addLog(msg) {
    this.state.logs.unshift(`T${this.state.round}: ${msg}`);
    if (this.state.logs.length > 40) this.state.logs.pop();
    this.state.ticker = msg;
  }

  setLastEvent(ico, title, desc, kind = 'vaat', actorName = '', actorAvatar = null, extra = {}) {
    this.state.eventSeq = (this.state.eventSeq || 0) + 1;
    const ev = {
      id: `${this.state.eventSeq}_${uid()}`,
      seq: this.state.eventSeq,
      ico,
      title,
      desc,
      kind,
      actorName,
      actorAvatar,
      cardId: extra.cardId || '',
      targetName: extra.targetName || '',
      targetAvatar: extra.targetAvatar || null,
      deltaText: extra.deltaText || '',
      blockText: extra.blockText || '',
      soundKey: extra.soundKey || kind,
      shake: !!extra.shake,
    };
    this.state.lastEvent = ev;
    if (!Array.isArray(this.state.recentEvents)) this.state.recentEvents = [];
    this.state.recentEvents.push(ev);
    if (this.state.recentEvents.length > 8) this.state.recentEvents.shift();
  }

  currentGoal() {
    return this.state.targetPts || 50;
  }

  getAllyId(pid) {
    const pair = (this.state.alliances || []).find((a) => a[0] === pid || a[1] === pid);
    if (!pair) return null;
    return pair[0] === pid ? pair[1] : pair[0];
  }

  trackMission(p, kind, value = 1) {
    if (!p || p.missionDone || !p.mission || this.state.phase !== 'playing') return;
    if (p.mission.id !== kind) return;
    if (kind === 'reach_25' || kind === 'reach_35' || kind === 'first_30') p.missionProg = Math.min(p.mission.goal, value);
    else p.missionProg = (p.missionProg || 0) + value;
    if (p.missionProg >= p.mission.goal) {
      p.missionDone = true;
      this.changeScore(p, p.mission.reward, `Gizli Görev: ${p.mission.title}`);
      this.addLog(`🕵️ ${p.name} gizli görevini tamamladı (+${p.mission.reward} Oy)!`);
      this.setLastEvent('🕵️', `GİZLİ GÖREV TAMAM!`, `${p.name}, "${p.mission.title}" görevinden +${p.mission.reward} Oy kaptı!`, 'gundem', p.name, p.avatar || null, { cardId: 'ev_mission', deltaText: `+${p.mission.reward} BONUS`, soundKey: 'ev_mission' });
    }
  }

  computeAwards() {
    const ps = this.state.players;
    const pick = (key, label, ico) => {
      let best = null, val = 0;
      ps.forEach((p) => {
        const v = (p.stats && p.stats[key]) || 0;
        if (v > val) { val = v; best = p; }
      });
      return best ? { ico, label, name: best.name, avatar: best.avatar || null, count: val } : null;
    };
    return [
      pick('sabotages', 'En Çok Sabotaj Yapan', '🔥'),
      pick('blocks', 'En Çok Bloklayan', '🛡️'),
      pick('vaats', 'En Büyük Vaatçi', '🎁'),
      pick('dmgTaken', 'Şanssız Kriz Kurbanı', '😭'),
    ].filter(Boolean);
  }

  changeScore(p, delta, reason) {
    const old = p.score;
    p.score = Math.max(0, p.score + delta);
    const diff = p.score - old;
    if (diff < 0 && p.stats) p.stats.dmgTaken = (p.stats.dmgTaken || 0) + (-diff);
    if (reason) this.addLog(`${p.name} ${diff >= 0 ? '+' : ''}${diff} Oy (${reason}) → ${p.score}`);
    if (diff > 0) {
      this.trackMission(p, 'reach_25', p.score);
      this.trackMission(p, 'reach_35', p.score);
      if (!this.state.first30Claimed && p.score >= 30) {
        this.state.first30Claimed = p.id;
        this.trackMission(p, 'first_30', p.score);
      }
    }
    return diff;
  }

  drawCard(type) {
    const key = type === 'vaat' ? 'vaatDeck' : 'kulisDeck';
    if (this.state[key].length === 0) {
      const template = type === 'vaat' ? VAATLER : KULISLER;
      const inHands = new Set();
      this.state.players.forEach((p) => p.hand.forEach((c) => { if (c.type === type) inHands.add(c.id); }));
      let fresh = makeDeck(template, type);
      const nonHeld = fresh.filter((c) => !inHands.has(c.id));
      if (nonHeld.length >= 10) fresh = nonHeld;
      this.state[key] = fresh;
      this.addLog(`🔄 ${type === 'vaat' ? 'Vaat' : 'Kulis'} destesi yeniden karıştırıldı.`);
    }
    return this.state[key].pop();
  }

  openNewGundem() {
    const s = this.state;
    if (s.gundemDeck.length === 0) s.gundemDeck = shuffle(GUNDEMLER);
    const unfairRound1Types = new Set(['leader_drop', 'underdog', 'boom', 'amnesty']);
    if (s.round === 1) {
      const fairIdx = s.gundemDeck.findIndex((g) => !unfairRound1Types.has(g.type));
      if (fairIdx >= 0) {
        s.gundem = s.gundemDeck.splice(fairIdx, 1)[0];
      } else {
        s.gundem = s.gundemDeck.pop();
      }
    } else {
      s.gundem = s.gundemDeck.pop();
    }
    s.roundBanner = {
      id: uid(),
      round: s.round,
      gundemId: s.gundem.id,
      gundemTitle: s.gundem.title,
      gundemIco: s.gundem.ico,
      gundemEff: s.gundem.eff,
    };
    s.actionUnlockAt = Date.now() + ROUND_LOCK_MS;
    this.addLog(`📺 GÜNDEM: ${s.gundem.title}`);

    const g = s.gundem;
    const min = Math.min(...s.players.map((p) => p.score));
    const max = Math.max(...s.players.map((p) => p.score));
    const allTied = min === max;

    if (g.type === 'dolar') {
      s.players.forEach((p) => {
        if (p.leader.id === 'fenomen') return;
        this.changeScore(p, p.leader.id === 'teknokrat' ? -1 : -3, g.title);
      });
    } else if (g.type === 'boom') {
      s.players.forEach((p) => this.changeScore(p, (!allTied && p.score === min) ? 5 : 2, g.title));
    } else if (g.type === 'amnesty') {
      let helped = 0;
      s.players.forEach((p) => { if (p.score === 0) { this.changeScore(p, 10, g.title); helped++; } });
      if (!helped) this.addLog(`🕊️ Baraj altında kimse yok, ${g.title} pas geçildi.`);
    } else if (g.type === 'tv') {
      const lucky = s.players[Math.floor(Math.random() * s.players.length)];
      this.changeScore(lucky, 4, g.title);
    } else if (g.type === 'all_plus_1') {
      s.players.forEach((p) => this.changeScore(p, 1, g.title));
    } else if (g.type === 'fuel_loss') {
      s.players.forEach((p) => {
        if (p.leader.id === 'fenomen') return;
        this.changeScore(p, p.leader.id === 'teknokrat' ? -1 : -2, g.title);
      });
    } else if (g.type === 'underdog') {
      if (allTied) {
        this.addLog(`📈 Herkes eşit puanda olduğu için ${g.title} kimseye bonus vermedi.`);
      } else {
        s.players.forEach((p) => { if (p.score === min) this.changeScore(p, 4, g.title); });
      }
    } else if (g.type === 'free_kulis') {
      s.players.forEach((p) => { if (p.hand.length < 7) p.hand.push(this.drawCard('kulis')); });
    } else if (g.type === 'free_vaat') {
      s.players.forEach((p) => { if (p.hand.length < 7) p.hand.push(this.drawCard('vaat')); });
    } else if (g.type === 'leader_drop') {
      if (allTied) {
        this.addLog(`⚖️ Herkes eşit puanda — lider yok, ${g.title} cezası uygulanmadı.`);
      } else {
        s.players.forEach((p) => { if (p.score === max && p.leader.id !== 'fenomen') this.changeScore(p, -2, g.title); });
      }
    } else if (g.type === 'blackout') {
      const taken = s.players.map((p) => (p.hand.length ? p.hand.splice(Math.floor(Math.random() * p.hand.length), 1)[0] : null));
      s.players.forEach((p, idx) => {
        const gift = taken[(idx - 1 + s.players.length) % s.players.length];
        if (gift) p.hand.push(gift);
      });
      this.addLog(`🕯️ ${g.title} — herkes 1 kartı yanındakine devretti!`);
    }
    s.players.forEach((p) => { p.muhalefetUsed = false; });
  }

  canPlayCard(p, c) {
    if (this.state.movesUsed >= (p.maxMoves || 2)) return false;
    if (this.state.pendingReaction) return false;
    if (c.kind === 'reaction_cancel' || c.kind === 'reaction_reflect') return false;
    // 1. Tur Kalkanı: 0 Oy ile başlandığı için sadece 2. turdan itibaren Baraj Altı kilitlenir!
    if (c.type === 'vaat' && ((p.score === 0 && this.state.round > 1) || p.banVaat)) return false;
    if (c.type === 'kulis' && (p.banKulis || this.state.gundem?.type === 'no_kulis')) return false;
    if (this.state.gundem?.type === 'no_social' && c.social) return false;
    return true;
  }

  checkWinner() {
    const goal = this.currentGoal();
    const finalists = this.state.players.filter((p) => p.score >= goal);
    if (!finalists.length) return false;
    finalists.sort((a, b) => b.score - a.score);
    const winner = finalists[0];
    this.state.phase = "finished";
    this.state.winnerId = winner.id;
    this.state.turnDeadline = null;
    this.state.awards = this.computeAwards();
    this.state.rematchVotes = [];
    this.addLog(`🏆 ${winner.name} %50+1 BARAJINI GEÇİP KAZANDI!`);
    this.setLastEvent('🏆', `${winner.name} KAZANDI!`, `${winner.score} Oy Puanı ile Balkon Konuşması zamanı!`, 'win', winner.name, winner.avatar || null);
    return true;
  }

  initInteractiveDice() {
    const s = this.state;
    const allIds = s.players.map((p) => p.id);
    s.diceState = {
      id: uid(),
      round: 1,
      isTieBreak: false,
      groupOrder: [allIds], // Sıralama grupları (eşitlik olanlar kendi alt grubunda kalır!)
      pendingIds: [...allIds],
      rolls: {}, // { playerId: { d1, d2, val } }
      deadline: Date.now() + 15000,
    };
    s.diceData = null;
    s.phase = "dice";
    this.addLog('🎲 Sıra belirleme zarı başladı! Ekrana dokunup 2 zarını at!');
  }

  recordDiceRoll(playerId) {
    const s = this.state;
    const ds = s.diceState;
    if (!ds || s.phase !== "dice") return false;
    if (!ds.pendingIds.includes(playerId)) return false;

    const d1 = 1 + randInt(6);
    const d2 = 1 + randInt(6);
    const val = d1 + d2;
    ds.rolls[playerId] = { d1, d2, val };
    ds.pendingIds = ds.pendingIds.filter((id) => id !== playerId);

    const p = s.players.find((x) => x.id === playerId);
    if (p) this.addLog(`🎲 ${p.name} zar attı: ${d1} + ${d2} = ${val}`);

    // Bu turdaki herkes zar attıysa grupları çöz!
    if (ds.pendingIds.length === 0) {
      // Her grubu en yüksek toplama göre sırala; eşit toplamda en büyük tek zar, hâlâ eşitse adil rastgele sıra
      const nextGroups = [];
      ds.groupOrder.forEach((grp) => {
        if (grp.length <= 1) { nextGroups.push(grp); return; }
        const buckets = {};
        grp.forEach((id) => {
          const v = ds.rolls[id]?.val || 2;
          if (!buckets[v]) buckets[v] = [];
          buckets[v].push(id);
        });
        const vals = Object.keys(buckets).map(Number).sort((a, b) => b - a);
        vals.forEach((v) => {
          nextGroups.push(buckets[v]);
        });
      });

      // SADECE 1. SIRA (oyuna ilk başlayacak kişi) için eşitlik varsa en fazla 1 kez tekrar zar atılır!
      // Alt sıralardaki (2.–8.) eşitlikler tekrar atmaya gerek kalmadan büyük tek zar + adil kura ile çözülür.
      const topGroup = nextGroups[0] || [];
      if (topGroup.length > 1 && ds.round < 2) {
        // Alt sıraları şimdiden kesinleştir
        const fixedRest = nextGroups.slice(1).flatMap((grp) => {
          if (grp.length <= 1) return grp;
          return shuffle(grp).sort((a, b) => {
            const ra = ds.rolls[a] || { d1: 1, d2: 1 };
            const rb = ds.rolls[b] || { d1: 1, d2: 1 };
            return Math.max(rb.d1, rb.d2) - Math.max(ra.d1, ra.d2);
          });
        });
        ds.groupOrder = [topGroup, ...fixedRest.map((id) => [id])];
        ds.pendingIds = [...topGroup];
        ds.round++;
        ds.isTieBreak = true;
        ds.deadline = Date.now() + 15000;
        topGroup.forEach((id) => { delete ds.rolls[id]; });
        this.addLog(`⚖️ 1. sıra için eşitlik! Sadece liderlik için tekrar 2 zar atılıyor.`);
        return true;
      }

      // Tüm sıra çözüldü! (Eşit kalanlar büyük tek zar, sonra adil kura ile ayrılır)
      const flatIds = nextGroups.flatMap((grp) => {
        if (grp.length <= 1) return grp;
        return shuffle(grp).sort((a, b) => {
          const ra = ds.rolls[a] || { d1: 1, d2: 1 };
          const rb = ds.rolls[b] || { d1: 1, d2: 1 };
          return Math.max(rb.d1, rb.d2) - Math.max(ra.d1, ra.d2);
        });
      });
      const ordered = flatIds.map((id) => s.players.find((p) => p.id === id)).filter(Boolean);
      s.players = ordered;
      s.diceData = {
        id: ds.id,
        finalOrder: ordered.map((pl, idx) => ({
          rank: idx + 1,
          id: pl.id,
          name: pl.name,
          avatar: pl.avatar || null,
          isBot: !!pl.isBot,
          d1: ds.rolls[pl.id]?.d1 || 0,
          d2: ds.rolls[pl.id]?.d2 || 0,
          firstVal: ds.rolls[pl.id]?.val || 0,
        })),
      };
      s.diceState = null;
      if (s.leaderMode === 'draft') {
        this.initLeaderDraft();
      } else {
        this.finishStartAfterDice();
      }
    }
    return true;
  }

  initLeaderDraft() {
    const s = this.state;
    s.leaderDraft = {
      id: uid(),
      order: s.players.map((p) => p.id),
      turnIdx: 0,
      picks: {},
      deadline: Date.now() + 30000,
    };
    s.phase = "leader_draft";
    this.addLog(`🏛️ Lider Kürsü Seçimi başladı! Zar sırasına göre 30 saniyede liderinizi seçin.`);
  }

  recordLeaderPick(playerId, leaderId) {
    const s = this.state;
    const ld = s.leaderDraft;
    if (!ld || s.phase !== "leader_draft") return "Seçim aşaması aktif değil.";
    const curId = ld.order[ld.turnIdx];
    if (curId !== playerId) return "Henüz senin seçim sıran değil!";
    const leaderObj = LEADERS.find((l) => l.id === leaderId);
    if (!leaderObj) return "Geçersiz lider.";
    if (Object.values(ld.picks).includes(leaderId)) return "Bu lider zaten seçildi!";

    ld.picks[playerId] = leaderId;
    const pl = s.players.find((p) => p.id === playerId);
    if (pl) this.addLog(`🏛️ ${pl.name}, "${leaderObj.name}" liderini seçti!`);
    ld.turnIdx++;

    if (ld.turnIdx >= ld.order.length) {
      const finalPicks = { ...ld.picks };
      s.leaderDraft = null;
      this.finishStartAfterDice(finalPicks);
    } else {
      ld.deadline = Date.now() + 30000;
    }
    return null;
  }

  finishStartAfterDice(draftPicks = null) {
    const s = this.state;
    const leaders = shuffle(LEADERS);
    const n = s.players.length;
    const startPts = 15;
    const modeInfo = GAME_MODES[s.mode] || GAME_MODES.classic;
    s.targetPts = modeInfo.target;
    s.alliances = [];
    s.allyRequest = null;
    s.pollSnapshot = null;
    s.awards = [];
    s.rematchVotes = [];
    s.roundStartScores = {};
    s.phase = "playing";
    s.round = 1;
    s.first30Claimed = null;
    s.currentIdx = 0;
    s.movesUsed = 0;
    s.passed = false;
    s.winnerId = null;
    s.pendingReaction = null;
    s.vaatDeck = makeDeck(VAATLER, 'vaat');
    s.kulisDeck = makeDeck(KULISLER, 'kulis');
    s.gundemDeck = shuffle(GUNDEMLER);

    s.players.forEach((p, i) => {
      p.score = startPts;
      const pickedId = draftPicks && draftPicks[p.id];
      const pickedObj = pickedId ? LEADERS.find((l) => l.id === pickedId) : null;
      p.leader = pickedObj || leaders[i % leaders.length];
      p.joker = JOKERS[randInt(JOKERS.length)];
      p.jokerUsed = false;
      p.mission = MISSIONS[randInt(MISSIONS.length)];
      p.missionProg = 0;
      p.missionDone = false;
      p.gotSabotagedThisCycle = false;
      p.stats = { sabotages: 0, blocks: 0, vaats: 0, dmgTaken: 0 };
      p.activeDoubleVaat = false;
      p.activeDoubleDmg = false;
      p.activeShield = false;
      p.activeMirror = false;
      p.hiddenScore = false;
      p.maxMoves = 2;
      p._turnStartDone = false;
      p.hand = [this.drawCard('vaat'), this.drawCard('vaat'), this.drawCard('kulis'), this.drawCard('kulis')];
      p.debtNext = 0;
      p.banKulis = false;
      p.banVaat = false;
      p.muhalefetUsed = false;
    });

    this.addLog(`🎲 Sıra belirlendi! İlk başlayan: ${s.players[0].name}!`);
    this.addLog(`🚀 Seçim başladı! (${n} oyuncu, Hedef: ${s.targetPts} Oy)`);
    s.players.forEach((p) => { s.roundStartScores[p.id] = p.score; });
    this.openNewGundem();
    s.actionUnlockAt = Date.now() + 14000;
    if (!s.players[s.currentIdx]?.isBot) {
      s.players[s.currentIdx]._turnStartDone = true;
      this.onTurnStartEffects();
    }
  }

  startGame() {
    const s = this.state;
    if (s.players.length < 2) return "En az 2 oyuncu gerekli!";
    s.logs = [];
    this.initInteractiveDice();
    return null;
  }

  onTurnStartEffects() {
    const s = this.state;
    const p = s.players[s.currentIdx];
    if (!p || s.phase !== "playing") return;
    if (p.leader.id === 'belediye' && s.round >= 2) this.changeScore(p, 1, 'Belediye Hizmeti');
    if (p.debtNext > 0) {
      this.changeScore(p, -p.debtNext, 'Vaat Faturası');
      p.debtNext = 0;
    }
    if (p.leader.id === 'fenomen' && s.round % 3 === 0) this.changeScore(p, 2, 'Takipçi Rüzgarı');
    this.checkWinner();
  }

  getTop2Split(pool) {
    if (!pool.length) return { definite: [], tiePool: [], pickCount: 0, cutoff: 0 };
    if (pool.length <= 2) return { definite: [...pool], tiePool: [], pickCount: 0, cutoff: 0 };
    const sorted = [...pool].sort((a, b) => b.score - a.score);
    const cutoff = sorted[1].score;
    const above = sorted.filter((x) => x.score > cutoff);
    const atCutoff = sorted.filter((x) => x.score === cutoff);
    const pickCount = 2 - above.length;
    if (atCutoff.length <= pickCount) {
      return { definite: [...above, ...atCutoff], tiePool: [], pickCount: 0, cutoff };
    }
    return { definite: above, tiePool: atCutoff, pickCount, cutoff };
  }

  attemptPlayCard(actorIdx, cardUid, targetId, targetIds = null) {
    const s = this.state;
    const actor = s.players[actorIdx];
    const cardIdx = actor.hand.findIndex((c) => c.uid === cardUid);
    if (cardIdx === -1) return "Kart bulunamadı.";
    const card = actor.hand[cardIdx];
    if (!this.canPlayCard(actor, card)) return "Bu kart şu an oynanamaz.";

    let targetIdx = null;
    let top2ChosenIds = null;
    if (card.type === 'kulis' && card.kind?.startsWith('target_')) {
      targetIdx = s.players.findIndex((p) => p.id === targetId && p.id !== actor.id);
      if (targetIdx === -1) return "Lütfen geçerli bir hedef seçin.";
    } else if (card.type === 'kulis' && card.kind === 'top2_dmg') {
      const pool = s.players.filter((x) => !x.hiddenScore);
      if (pool.length) {
        const split = this.getTop2Split(pool);
        if (split.tiePool.length > split.pickCount) {
          const validIds = new Set(split.tiePool.map((x) => x.id));
          const reqIds = Array.isArray(targetIds) ? [...new Set(targetIds)].filter((id) => validIds.has(id)) : [];
          if (reqIds.length === split.pickCount) {
            top2ChosenIds = reqIds;
          } else if (actor.isBot) {
            const pref = split.tiePool.filter((x) => x.id !== actor.id);
            const fallback = pref.length >= split.pickCount ? pref : split.tiePool;
            top2ChosenIds = fallback.slice(0, split.pickCount).map((x) => x.id);
          } else {
            return `İlk 2 sırada eşitlik var! Lütfen ${split.pickCount} oyuncu seçin.`;
          }
        }
      }
    } else if (card.type === 'kulis' && ['top_dmg', 'top_dmg_3', 'top_dmg_5'].includes(card.kind)) {
      const pool = s.players.filter((x) => !x.hiddenScore);
      if (pool.length) {
        const max = Math.max(...pool.map((x) => x.score));
        let leaders = pool.filter((x) => x.score === max);
        const rivalLeaders = leaders.filter((x) => x.id !== actor.id);
        if (rivalLeaders.length) leaders = rivalLeaders;
        if (leaders.length > 1) {
          if (targetId) {
            const chosenIdx = s.players.findIndex((p) => p.id === targetId && leaders.some((l) => l.id === p.id));
            if (chosenIdx === -1) return "Lütfen eşit liderlerden birini seçin.";
            targetIdx = chosenIdx;
          } else if (actor.isBot) {
            targetIdx = s.players.findIndex((p) => p.id === leaders[0].id);
          } else {
            return "Zirvede eşitlik var! Hedef lideri seçin.";
          }
        } else {
          targetIdx = s.players.findIndex((p) => p.id === leaders[0].id);
        }
      }
    }

    actor.hand.splice(cardIdx, 1);
    s.movesUsed++;

    const targetObj = targetIdx !== null && targetIdx >= 0 ? s.players[targetIdx] : null;
    // Koalisyon / İttifak İhanet Kontrolü (-6 Oy Ceza!)
    if (card.type === 'kulis' && targetObj && card.kind !== 'target_deal' && this.getAllyId(actor.id) === targetObj.id) {
      s.alliances = (s.alliances || []).filter((a) => !(a.includes(actor.id) && a.includes(targetObj.id)));
      this.changeScore(actor, -6, 'Koalisyon İhanet Cezası');
      this.addLog(`💔 ${actor.name}, ittifak ortağı ${targetObj.name}'ya saldırıp -6 Oy ihanet cezası yedi!`);
      this.setLastEvent('💔', 'KOALİSYON İHANETİ!', `${actor.name} sözünü bozdu ve -6 Oy İhanet Cezası yedi!`, 'block', actor.name, actor.avatar || null, {
        cardId: 'ev_betrayal', targetName: targetObj.name, targetAvatar: targetObj.avatar || null, deltaText: '-6 OY CEZA!', blockText: '💔 İTTİFAK BOZULDU', soundKey: 'ev_betrayal', shake: true
      });
    }
    if (card.type === 'kulis' && targetObj && targetObj.activeShield) {
      targetObj.activeShield = false;
      if (targetObj.stats) targetObj.stats.blocks = (targetObj.stats.blocks || 0) + 1;
      this.addLog(`🛡️ ${targetObj.name}'nın Dokunulmazlık Kalkanı, ${actor.name}'nın "${card.title}" saldırısını engelledi!`);
      this.setLastEvent('🛡️', 'KALKAN ENGELLEDİ!', `${targetObj.name}, Dokunulmazlık Jokeri ile "${card.title}" saldırısını sıfırladı!`, 'block', targetObj.name, targetObj.avatar || null, {
        cardId: 'shield', targetName: actor.name, targetAvatar: actor.avatar || null, deltaText: 'ENGELLENDİ (0 OY)', blockText: `🛡️ ${targetObj.name} KALKANI`, soundKey: 'shield', shake: true
      });
      return null;
    }

    if (card.type === 'kulis' && targetObj && targetObj.activeMirror) {
      targetObj.activeMirror = false;
      if (targetObj.stats) targetObj.stats.blocks = (targetObj.stats.blocks || 0) + 1;
      this.addLog(`🪞 ${targetObj.name}'nın Ayna Jokeri, ${actor.name}'nın "${card.title}" saldırısını geri yansıttı!`);
      this.executeCardEffect(targetIdx, card, actorIdx);
      this.setLastEvent('🪞', 'AYNA GERİ YANSITTI!', `${targetObj.name}, "${card.title}" saldırısını birebir ${actor.name}'ya geri vurdu!`, 'block', targetObj.name, targetObj.avatar || null, {
        cardId: 'mirror', targetName: actor.name, targetAvatar: actor.avatar || null, deltaText: 'AYNA YANSIMASI!', blockText: `🪞 ${targetObj.name} AYNA`, soundKey: 'mirror', shake: true
      });
      return null;
    }

    for (let i = 0; i < s.players.length; i++) {
      if (i === actorIdx) continue;
      const opp = s.players[i];
      const rIdx = opp.hand.findIndex(
        (c) => c.kind === 'reaction_cancel' || (c.kind === 'reaction_reflect' && targetIdx === i && card.type === 'kulis')
      );
      if (rIdx !== -1) {
        const rCard = opp.hand[rIdx];
        if (opp.isBot) {
          if (Math.random() < 0.55) {
            opp.hand.splice(rIdx, 1);
            if (opp.stats) opp.stats.blocks = (opp.stats.blocks || 0) + 1;
            const targetObj = targetIdx !== null && targetIdx >= 0 ? s.players[targetIdx] : null;
            if (rCard.kind === 'reaction_reflect') {
              const actualLoss = this.changeScore(actor, -2, `Müşahit İtirazı (${opp.name})`);
              this.setLastEvent(
                '📦',
                'BLOKLANDI & YANSIDI!',
                `${opp.name}, ${actor.name}'nın "${card.title}" hamlesini engelledi!`,
                'block',
                opp.name,
                opp.avatar || null,
                {
                  cardId: rCard.id,
                  targetName: actor.name,
                  targetAvatar: actor.avatar || null,
                  deltaText: `${actualLoss} OY YANSIDI`,
                  blockText: `🛡️ ${opp.name} BLOKLADI`,
                  soundKey: 'block',
                  shake: true,
                }
              );
            } else {
              this.addLog(`🛑 ${opp.name}, ${actor.name}'nın "${card.title}" kartını İPTAL etti!`);
              this.setLastEvent(
                '📺',
                'SON DAKİKA BLOK!',
                `${opp.name}, ${actor.name}'nın "${card.title}" kartını iptal etti!`,
                'block',
                opp.name,
                opp.avatar || null,
                {
                  cardId: rCard.id,
                  targetName: actor.name,
                  targetAvatar: actor.avatar || null,
                  deltaText: `İPTAL EDİLDİ (0 OY)`,
                  blockText: `🛑 ${opp.name} ENGELLEDİ`,
                  soundKey: 'block',
                  shake: true,
                }
              );
            }
            return null;
          }
        } else {
          s.pendingReaction = {
            actorIdx,
            card,
            targetIdx,
            top2ChosenIds,
            reactorIdx: i,
            reactCardIdx: rIdx,
            reactCardTitle: rCard.title,
            reactCardKind: rCard.kind,
            deadline: Date.now() + REACT_MS,
          };
          this.addLog(`⚡ ${opp.name}'nın tepki hakkı bekleniyor...`);
          return null;
        }
      }
    }

    this.executeCardEffect(actorIdx, card, targetIdx, top2ChosenIds);
    return null;
  }

  resolveReaction(playerId, useIt) {
    const s = this.state;
    const pr = s.pendingReaction;
    if (!pr) return;
    const reactor = s.players[pr.reactorIdx];
    if (reactor.id !== playerId) return;

    s.pendingReaction = null;
    if (useIt) {
      const rCard = reactor.hand.splice(pr.reactCardIdx, 1)[0];
      const actor = s.players[pr.actorIdx];
      if (reactor.stats) reactor.stats.blocks = (reactor.stats.blocks || 0) + 1;
      if (rCard && rCard.kind === 'reaction_reflect') {
        const actualLoss = this.changeScore(actor, -2, `Müşahit İtirazı (${reactor.name})`);
        this.setLastEvent(
          '📦',
          'BLOKLANDI & YANSIDI!',
          `${reactor.name}, ${actor.name}'nın "${pr.card.title}" saldırısını geri yansıttı!`,
          'block',
          reactor.name,
          reactor.avatar || null,
          {
            cardId: rCard.id,
            targetName: actor.name,
            targetAvatar: actor.avatar || null,
            deltaText: `${actualLoss} OY YANSIDI`,
            blockText: `🛡️ ${reactor.name} BLOKLADI`,
            soundKey: 'block',
            shake: true,
          }
        );
      } else {
        this.addLog(`🛑 ${reactor.name}, ${actor.name}'nın "${pr.card.title}" kartını İPTAL etti!`);
        this.setLastEvent(
          '📺',
          'SON DAKİKA BLOK!',
          `${reactor.name}, ${actor.name}'nın "${pr.card.title}" hamlesini çöpe attı!`,
          'block',
          reactor.name,
          reactor.avatar || null,
          {
            cardId: rCard ? rCard.id : 'sondakika',
            targetName: actor.name,
            targetAvatar: actor.avatar || null,
            deltaText: `İPTAL EDİLDİ (0 OY)`,
            blockText: `🛑 ${reactor.name} ENGELLEDİ`,
            soundKey: 'block',
            shake: true,
          }
        );
      }
      this.checkWinner();
    } else {
      this.executeCardEffect(pr.actorIdx, pr.card, pr.targetIdx, pr.top2ChosenIds || null);
    }
  }

  executeCardEffect(actorIdx, card, targetIdx, top2ChosenIds = null) {
    const s = this.state;
    const p = s.players[actorIdx];
    let summary = '';
    let targetObj = null;
    let deltaText = '';
    let blockText = '';
    let soundKey = card.id || card.type;
    let shake = false;
    let evKind = card.type;

    if (card.type === 'vaat') {
      if (p.stats) p.stats.vaats = (p.stats.vaats || 0) + 1;
      this.trackMission(p, 'play_vaat_3', 1);
      this.trackMission(p, 'play_vaat_8', 1);
      let pts = card.pts;
      let notes = [];
      if (card.gamble) {
        const winVal = card.gambleWin ?? 8;
        const loseVal = card.gambleLose ?? -2;
        if (Math.random() < 0.5) {
          pts = winVal;
          notes.push(`Tura geldi!`);
          soundKey = card.id;
        } else {
          pts = loseVal;
          notes.push(`Yazı geldi!`);
          soundKey = `${card.id}_fail`;
          shake = true;
        }
      } else {
        const base = pts;
        if (s.gundem?.type === 'half_vaat') {
          pts = Math.floor(pts / 2);
          notes.push(`Bayram Tatili: ${base}→${pts}`);
        }
        if (s.gundem?.type === 'early_boost') {
          pts += 1;
          notes.push(`Erken Seçim +1`);
        }
        if (card.tag === 'proje' && p.leader.id === 'muteahhit') {
          pts += 2;
          notes.push(`Müteahhit +2`);
        }
        const minScore = Math.min(...s.players.map((x) => x.score));
        if (p.leader.id === 'bagimsiz' && p.score === minScore) {
          pts += 3;
          notes.push(`Bağımsız +3`);
        }
        if (p.leader.id === 'teknokrat' && !p.teknoVaatUsed) {
          p.teknoVaatUsed = true;
          pts += 1;
          notes.push(`Teknokrat +1`);
        }

        const muhalif = (s.round || 1) >= 2
          ? s.players.find((x, i) => i !== actorIdx && x.leader.id === 'muhalefet' && !x.muhalefetUsed)
          : null;
        if (muhalif && pts >= 5) {
          muhalif.muhalefetUsed = true;
          if (muhalif.stats) muhalif.stats.blocks = (muhalif.stats.blocks || 0) + 1;
          const before = pts;
          pts = Math.ceil(pts / 2);
          const cut = before - pts;
          blockText = `📢 ${muhalif.name} BLOKLADI (-${cut} OY)`;
          notes.push(`${muhalif.name} itirazı (Vaadi yarıya indirdi): ${before}→${pts}`);
          this.addLog(`📢 ${muhalif.name} itiraz etti! ${p.name}'nın vaadi ${before}→${pts} Oy düştü (-${cut} kesinti).`);
          evKind = 'block';
          soundKey = 'block_muhalefet';
          shake = true;
        }
      }
      if (p.activeDoubleVaat && pts > 0) {
        p.activeDoubleVaat = false;
        const before = pts;
        pts = pts * 2;
        notes.push(`2X Joker: ${before}→${pts}`);
        blockText = `✨ 2X JOKER AKTİF!`;
      }
      const actual = this.changeScore(p, pts, card.title);
      deltaText = `${actual >= 0 ? '+' : ''}${actual} OY`;
      summary = `${p.name} ${actual >= 0 ? '+' : ''}${actual} Oy aldı` + (notes.length ? ` (${notes.join(' · ')})` : '!');

      if (card.allMinus) {
        s.players.forEach((o, i) => { if (i !== actorIdx) this.changeScore(o, -card.allMinus, 'Zam Kıskançlığı'); });
        summary += ` · Rakipler -${card.allMinus}`;
      }
      if (card.debtNext) p.debtNext += card.debtNext;
      if (card.drawKulis && p.hand.length < 7) p.hand.push(this.drawCard('kulis'));
      if (card.drawVaat && p.hand.length < 7) p.hand.push(this.drawCard('vaat'));
      if (card.stealNext) {
        const next = s.players[(actorIdx + 1) % s.players.length];
        targetObj = next;
        const taken = -this.changeScore(next, -card.stealNext, `Miting Şovu (${p.name})`);
        const gained = this.changeScore(p, taken, 'Miting Şovu');
        summary = `${p.name}, ${next.name}'dan ${gained} Oy çekti (+${actual} vaat)!`;
        deltaText = `+${actual + gained} OY`;
      }
    } else {
      if (p.stats) p.stats.sabotages = (p.stats.sabotages || 0) + 1;
      this.trackMission(p, 'play_kulis_3', 1);
      this.trackMission(p, 'play_kulis_6', 1);
      const t = targetIdx !== null && targetIdx >= 0 ? s.players[targetIdx] : null;
      const dmgMult = (p.activeDoubleDmg && ['target_dmg','target_swap_shift','target_steal_pts','target_steal_pts_draw','top_dmg','top_dmg_5','all_others_dmg','top2_dmg'].includes(card.kind)) ? 2 : 1;
      if (dmgMult === 2) { p.activeDoubleDmg = false; blockText = '💥 -2X JOKER AKTİF!'; }
      targetObj = t;
      switch (card.kind) {
        case 'target_dmg': {
          const loss = this.changeScore(t, -(card.dmg * dmgMult), `${card.title} (${p.name})`);
          if (loss < 0) { t.gotSabotagedThisCycle = true; this.trackMission(p, 'kulis_hit_3', 1); }
          deltaText = `${loss} OY`;
          summary = `${p.name}, ${t.name}'ya ${loss} Oy vurdu!` + (dmgMult === 2 ? ' (-2X Joker!)' : '');
          shake = true;
          break;
        }
        case 'target_swap_shift': {
          const taken = -this.changeScore(t, -(4 * dmgMult), `${card.title} (${p.name})`);
          const gained = this.changeScore(p, taken, card.title);
          if (taken > 0) { t.gotSabotagedThisCycle = true; this.trackMission(p, 'kulis_hit_3', 1); }
          deltaText = `±${gained} OY`;
          summary = `${p.name}, ${t.name}'dan ${gained} Oy alıp kendine ekledi!`;
          shake = true;
          break;
        }
        case 'target_steal_pts': {
          const taken = -this.changeScore(t, -(card.amt * dmgMult), `${card.title} (${p.name})`);
          const gained = this.changeScore(p, taken, card.title);
          if (taken > 0) { t.gotSabotagedThisCycle = true; this.trackMission(p, 'kulis_hit_3', 1); }
          if (gained > 0) this.trackMission(p, 'steal_1', 1);
          deltaText = `±${gained} OY`;
          summary = `${p.name}, ${t.name}'dan ${gained} Oy çaldı!`;
          shake = true;
          break;
        }
        case 'target_steal_pts_draw': {
          const taken = -this.changeScore(t, -(card.amt * dmgMult), `${card.title} (${p.name})`);
          const gained = this.changeScore(p, taken, card.title);
          if (taken > 0) { t.gotSabotagedThisCycle = true; this.trackMission(p, 'kulis_hit_3', 1); }
          if (gained > 0) this.trackMission(p, 'steal_1', 1);
          if (p.hand.length < 7) p.hand.push(this.drawCard('vaat'));
          deltaText = `+${gained} +KART`;
          summary = `${p.name}, ${t.name}'dan ${gained} Oy çaldı + 1 Vaat çekti!`;
          shake = true;
          break;
        }
        case 'target_steal_card':
          if (t.hand.length > 0) {
            const stolen = t.hand.splice(Math.floor(Math.random() * t.hand.length), 1)[0];
            p.hand.push(stolen);
            this.trackMission(p, 'steal_1', 1);
            summary = `${p.name}, ${t.name}'dan 1 kart çaldı!`;
            deltaText = `+1 KART`;
            if (p.leader.id === 'kulis_kurdu') {
              this.changeScore(p, 2, 'Kulis Kurdu');
              summary += ' (Kulis Kurdu +2 Oy!)';
              deltaText = `+1 KART / +2 OY`;
            }
          } else {
            summary = `${t.name}'nın elinde kart yoktu.`;
            deltaText = `BOŞ`;
          }
          break;
        case 'target_ban_kulis':
          t.banKulis = true;
          deltaText = `🚫 KULİS`;
          summary = `${p.name}, ${t.name}'ya Kulis yasağı koydu!`;
          break;
        case 'target_ban_vaat':
          t.banVaat = true;
          deltaText = `🚫 VAAT`;
          summary = `${p.name}, ${t.name}'ya Vaat yasağı koydu!`;
          break;
        case 'target_deal': {
          const dAmt = card.amt || 3;
          this.changeScore(p, dAmt, 'Pazarlık');
          this.changeScore(t, dAmt, 'Pazarlık');
          let extra = '';
          if (p.leader.id === 'kulis_kurdu') { this.changeScore(p, 2, 'Kulis Kurdu'); extra = ' (Kulis Kurdu +2!)'; }
          deltaText = `+${dAmt} / +${dAmt} OY`;
          summary = `${p.name} ile ${t.name} anlaştı!${extra}`;
          break;
        }
        case 'top_dmg':
        case 'top_dmg_3':
        case 'top_dmg_5': {
          const baseDmg = card.kind === 'top_dmg_5' ? 5 : (card.kind === 'top_dmg_3' ? 3 : 4);
          const pool = s.players.filter((x) => !x.hiddenScore);
          if (!pool.length) {
            deltaText = `GİZLİ`;
            summary = `Tüm adaylar Gizli Sandık'ta — kimse etkilenmedi!`;
            break;
          }
          const max = Math.max(...pool.map((x) => x.score));
          let leaders = pool.filter((x) => x.score === max);
          const rivalLeaders = leaders.filter((x) => x.id !== p.id);
          if (rivalLeaders.length) leaders = rivalLeaders;
          const victim = (t && leaders.some((l) => l.id === t.id)) ? t : leaders[0];
          targetObj = victim;
          const actualLoss = this.changeScore(victim, -(baseDmg * dmgMult), `${card.title} (${p.name})`);
          if (actualLoss < 0) { victim.gotSabotagedThisCycle = true; this.trackMission(p, 'kulis_hit_3', 1); }
          deltaText = `LİDER ${actualLoss} OY`;
          summary = `${p.name} → ${victim.name} (${actualLoss} Oy)!` + (dmgMult === 2 ? ' (-2X Joker!)' : '');
          shake = true;
          break;
        }
        case 'all_others_dmg':
          s.players.forEach((x, i) => {
            if (i !== actorIdx) {
              const actualLoss = this.changeScore(x, -(card.dmg * dmgMult), `${card.title} (${p.name})`);
              if (actualLoss < 0) { x.gotSabotagedThisCycle = true; this.trackMission(p, 'kulis_hit_3', 1); }
            }
          });
          deltaText = `RAKİPLER -${card.dmg * dmgMult} OY`;
          summary = `${p.name} diğer herkese -${card.dmg * dmgMult} Oy vurdu!`;
          shake = true;
          break;
        case 'self_boost':
          this.changeScore(p, card.amt, card.title);
          deltaText = `+${card.amt} OY`;
          summary = `${p.name} → +${card.amt} Oy garantiledi!`;
          break;
        case 'self_boost_draw':
          this.changeScore(p, card.amt, card.title);
          if (p.hand.length < 7) p.hand.push(this.drawCard('vaat'));
          deltaText = `+${card.amt} OY / +1 KART`;
          summary = `${p.name} → +${card.amt} Oy & +1 Vaat çekti!`;
          break;
        case 'top2_dmg': {
          const pool = s.players.filter((x) => !x.hiddenScore);
          if (!pool.length) {
            deltaText = `GİZLİ`;
            summary = `Tüm adaylar Gizli Sandık'ta — kimse etkilenmedi!`;
            break;
          }
          const split = this.getTop2Split(pool);
          let targets = [...split.definite];
          if (split.pickCount > 0 && split.tiePool.length) {
            if (Array.isArray(top2ChosenIds) && top2ChosenIds.length === split.pickCount) {
              targets.push(...split.tiePool.filter((x) => top2ChosenIds.includes(x.id)));
            } else {
              targets.push(...split.tiePool.slice(0, split.pickCount));
            }
          }
          targets.forEach((x) => {
            const actualLoss = this.changeScore(x, -(2 * dmgMult), `${card.title} (${p.name})`);
            if (actualLoss < 0) { x.gotSabotagedThisCycle = true; this.trackMission(p, 'kulis_hit_3', 1); }
          });
          deltaText = `İLK 2 -${2 * dmgMult} OY`;
          summary = `${p.name} → ${targets.map(x => x.name).join(' & ')} (-${2 * dmgMult} Oy)!`;
          shake = true;
          break;
        }
        case 'pass_cards': {
          const taken = s.players.map((x) => (x.hand.length ? x.hand.splice(Math.floor(Math.random() * x.hand.length), 1)[0] : null));
          s.players.forEach((x, idx) => {
            const g = taken[(idx - 1 + s.players.length) % s.players.length];
            if (g) x.hand.push(g);
          });
          deltaText = `KARTLAR DEĞİŞTİ`;
          summary = `${p.name} meclisi karıştırdı! Herkes 1 kart devretti!`;
          shake = true;
          break;
        }
        case 'refresh_hand': {
          const cnt = Math.max(4, p.hand.length);
          p.hand = [];
          for (let i = 0; i < cnt; i++) p.hand.push(this.drawCard(i % 2 === 0 ? 'vaat' : 'kulis'));
          this.changeScore(p, 2, card.title);
          deltaText = `+2 OY / YENİ EL`;
          summary = `${p.name} elini yeniledi (+2 Oy)!`;
          break;
        }
        case 'soup_all':
          this.changeScore(p, 2, 'Çorba Dağıtımı');
          s.players.forEach((x, i) => { if (i !== actorIdx) this.changeScore(x, 1, 'Çorba İkramı'); });
          deltaText = `+2 / HERKES +1`;
          summary = `${p.name} çorba dağıttı (+2 / diğerleri +1 Oy)!`;
          break;
        case 'draw_two':
          if (p.hand.length < 7) p.hand.push(this.drawCard('vaat'));
          if (p.hand.length < 7) p.hand.push(this.drawCard('kulis'));
          deltaText = `+2 KART`;
          summary = `${p.name} el limitine kadar kart çekti (Vaat + Kulis)!`;
          break;
      }
    }

    this.setLastEvent(card.ico, card.title, summary, evKind, p.name, p.avatar || null, {
      cardId: card.id,
      targetName: targetObj ? targetObj.name : '',
      targetAvatar: targetObj ? (targetObj.avatar || null) : null,
      deltaText,
      blockText,
      soundKey,
      shake,
    });
    this.checkWinner();
  }

  endTurn() {
    const s = this.state;
    if (s.phase !== "playing" || s.pendingReaction) return;
    const me = s.players[s.currentIdx];
    if ((s.movesUsed || 0) >= 2) this.trackMission(me, 'double_play_2', 1);
    if (!me.gotSabotagedThisCycle && s.round >= 1) this.trackMission(me, 'survive_sabotage_2', 1);
    me.gotSabotagedThisCycle = false;
    if (me.leader.id === 'populist' && me.hand.length <= 1) {
      this.changeScore(me, 3, 'Popülist Kürsü Şovu');
      if (this.checkWinner()) return;
    }
    me.teknoVaatUsed = false;
    me.banKulis = false;
    me.banVaat = false;
    me.maxMoves = 2;
    me.hand.push(this.drawCard('vaat'), this.drawCard('kulis'));
    while (me.hand.length > 6) me.hand.shift();

    s.movesUsed = 0;
    s.passed = false;
    s.currentIdx = (s.currentIdx + 1) % s.players.length;
    s.actionUnlockAt = Date.now() + TURN_LOCK_MS;
    const nextP = s.players[s.currentIdx];
    if (nextP.hiddenScore) nextP.hiddenScore = false; // 1 tam tur sonra gizlilik açılır
    nextP._turnStartDone = false;
    if (s.currentIdx === 0) {
      // Tur sonu Canlı Anket Grafiği
      const prevMap = s.roundStartScores || {};
      s.pollSnapshot = {
        id: uid(),
        round: s.round,
        rows: s.players.map((pl) => ({
          name: pl.name,
          avatar: pl.avatar || null,
          isBot: !!pl.isBot,
          score: pl.score,
          hiddenScore: !!pl.hiddenScore,
          delta: pl.score - (prevMap[pl.id] !== undefined ? prevMap[pl.id] : pl.score),
        })),
      };
      s.players.forEach((pl) => { s.roundStartScores[pl.id] = pl.score; });
      s.round++;
      this.openNewGundem();
      // Anket grafiği (3.9s) + yeni tur bannerı (2.0s) boyunca sonraki oyuncunun süresi başlamasın!
      s.actionUnlockAt = Date.now() + 6200;
    }
    // Bot ise pasif puanını hemen değil, kendi hamlesi başladığında uygula (kafa karışıklığını önler!)
    if (!nextP.isBot) {
      nextP._turnStartDone = true;
      this.onTurnStartEffects();
    }
  }

  runBotIfNeeded() {
    // Bot hamleleri artık alarm() üzerinden adım adım çalışır;
    // bu fonksiyon geriye dönük çağrıları güvenli şekilde boş geçer.
  }

  async webSocketMessage(ws, message) {
    let msg;
    try { msg = JSON.parse(message); } catch (_) { return; }

    const s = this.state;
    const att = ws.deserializeAttachment() || {};
    const pid = att.playerId;

    if (msg.type === "join") {
      const name = String(msg.name || "Oyuncu").trim().slice(0, 18) || "Oyuncu";
      const wantId = String(msg.playerId || uid()).slice(0, 40);
      const avatar = (typeof msg.avatar === "string" && msg.avatar.startsWith("data:image/") && msg.avatar.length < 22000)
        ? msg.avatar : null;

      // Aynı playerId ile açık kalmış eski WebSocket'leri temizle (2 kez eklenme bug'ı fix!)
      for (const otherWs of this.ctx.getWebSockets()) {
        if (otherWs !== ws) {
          const otherAtt = otherWs.deserializeAttachment();
          if (otherAtt && otherAtt.playerId === wantId) {
            try { otherWs.close(1000, "replaced"); } catch (_) {}
          }
        }
      }

      let existing = s.players.find((p) => p.id === wantId);
      if (!existing) {
        if (s.phase !== "lobby") {
          this.sendError(ws, "Bu oda zaten oyuna başlamış! Yeni bir oda kurun.");
          return;
        }
        if (s.players.length >= 8) {
          this.sendError(ws, "Oda dolu (maks. 8 oyuncu)!");
          return;
        }
        existing = {
          id: wantId,
          name,
          avatar,
          isBot: false,
          score: 15,
          leader: LEADERS[0],
          hand: [],
          debtNext: 0,
          banKulis: false,
          banVaat: false,
          muhalefetUsed: false,
        };
        s.players.push(existing);
        if (!s.hostId) s.hostId = existing.id;
        this.addLog(`👋 ${name} odaya katıldı.`);
      } else {
        existing.name = name || existing.name;
        if (avatar) existing.avatar = avatar;
      }

      ws.serializeAttachment({ playerId: existing.id });
      this.save();
      this.broadcast();
      await this.syncPublicRegistry();
      return;
    }

    if (!pid) { this.sendError(ws, "Önce odaya katılın."); return; }

    if (msg.type === "update_avatar") {
      const p = s.players.find((x) => x.id === pid);
      if (p && typeof msg.avatar === "string" && msg.avatar.startsWith("data:image/") && msg.avatar.length < 22000) {
        p.avatar = msg.avatar;
        this.save();
        this.broadcast();
      }
      return;
    }

    if (msg.type === "add_bot") {
      if (pid !== s.hostId || s.phase !== "lobby") return;
      if (s.players.length >= 8) return this.sendError(ws, "Oda dolu (maks. 8 oyuncu)!");
      const botNames = ['Ankara Bot', 'Meclis Bot', 'Kulis Bot', 'Sandık Bot', 'Miting Bot', 'Balkon Bot', 'Trafik Bot'];
      const bName = botNames[s.players.length % botNames.length];
      s.players.push({
        id: 'bot_' + uid(),
        name: bName,
        avatar: null,
        isBot: true,
        score: 15,
        leader: LEADERS[0],
        hand: [],
        debtNext: 0,
        banKulis: false,
        banVaat: false,
        muhalefetUsed: false,
      });
      this.save();
      this.broadcast();
      await this.syncPublicRegistry();
      return;
    }

    if (msg.type === "remove_player") {
      if (pid !== s.hostId || s.phase !== "lobby") return;
      if (msg.targetId === s.hostId) return;
      s.players = s.players.filter((p) => p.id !== msg.targetId);
      this.save();
      this.broadcast();
      await this.syncPublicRegistry();
      return;
    }

    if (msg.type === "set_mode") {
      if (pid !== s.hostId || s.phase !== "lobby") return;
      if (GAME_MODES[msg.mode]) {
        s.mode = msg.mode;
        s.targetPts = GAME_MODES[msg.mode].target;
        this.save();
        this.broadcast();
        await this.syncPublicRegistry();
      }
      return;
    }

    if (msg.type === "set_leader_mode") {
      if (pid !== s.hostId || s.phase !== "lobby") return;
      if (msg.leaderMode === "random" || msg.leaderMode === "draft") {
        s.leaderMode = msg.leaderMode;
        this.save();
        this.broadcast();
        await this.syncPublicRegistry();
      }
      return;
    }

    if (msg.type === "set_visibility") {
      if (pid !== s.hostId || s.phase !== "lobby") return;
      if (msg.visibility === "private" || msg.visibility === "public") {
        s.visibility = msg.visibility;
        this.save();
        this.broadcast();
        await this.syncPublicRegistry();
      }
      return;
    }

    if (msg.type === "pick_leader") {
      if (s.phase !== "leader_draft") return;
      const err = this.recordLeaderPick(pid, msg.leaderId);
      if (err) return this.sendError(ws, err);
      await this.scheduleNextAlarm();
      this.save();
      this.broadcast();
      return;
    }

    if (msg.type === "propose_ally") {
      if (s.phase !== "playing" || s.players.length < 4) return this.sendError(ws, "Koalisyon 4–8 kişilik oyunlarda açılır!");
      if (this.getAllyId(pid)) return this.sendError(ws, "Zaten bir ittifak ortağın var!");
      const target = s.players.find((x) => x.id === msg.targetId && x.id !== pid);
      if (!target) return;
      if (this.getAllyId(target.id)) return this.sendError(ws, `${target.name}'nın zaten bir ortağı var!`);
      const me = s.players.find((x) => x.id === pid);
      if (target.isBot) {
        s.alliances.push([me.id, target.id]);
        this.addLog(`🤝 ${me.name} ile ${target.name} Resmi Koalisyon imzaladı!`);
        this.setLastEvent('🤝', 'KOALİSYON KURULDU!', `${me.name} ve ${target.name} birbirine saldırmama sözü verdi!`, 'gundem', me.name, me.avatar || null, { cardId: 'ev_coalition', targetName: target.name, targetAvatar: target.avatar || null, deltaText: '🤝 İTTİFAK', soundKey: 'ev_coalition' });
      } else {
        s.allyRequest = { fromId: me.id, fromName: me.name, toId: target.id, toName: target.name };
        this.addLog(`🤝 ${me.name}, ${target.name}'ya Koalisyon teklif etti!`);
      }
      this.save();
      this.broadcast();
      return;
    }

    if (msg.type === "respond_ally") {
      const req = s.allyRequest;
      if (!req || req.toId !== pid) return;
      s.allyRequest = null;
      if (msg.accept && !this.getAllyId(req.fromId) && !this.getAllyId(req.toId)) {
        s.alliances.push([req.fromId, req.toId]);
        this.addLog(`🤝 ${req.fromName} ile ${req.toName} Resmi Koalisyon imzaladı!`);
        this.setLastEvent('🤝', 'KOALİSYON KURULDU!', `${req.fromName} ve ${req.toName} ittifak kurdu! İhanet cezası -6 Oy!`, 'gundem', req.fromName, null, { cardId: 'ev_coalition', targetName: req.toName, deltaText: '🤝 İTTİFAK', soundKey: 'ev_coalition' });
      } else {
        this.addLog(`🚫 ${req.toName}, ${req.fromName}'nın ittifak teklifini reddetti.`);
      }
      this.save();
      this.broadcast();
      return;
    }

    if (msg.type === "roll_dice") {
      if (s.phase !== "dice" || !s.diceState) return;
      const ok = this.recordDiceRoll(pid);
      if (ok) {
        await this.scheduleNextAlarm();
        this.save();
        this.broadcast();
      }
      return;
    }

    if (msg.type === "start") {
      if (pid !== s.hostId) return;
      const err = this.startGame();
      if (err) { this.sendError(ws, err); return; }
      await this.scheduleNextAlarm();
      this.save();
      this.broadcast();
      await this.syncPublicRegistry();
      return;
    }

    if (msg.type === "use_joker") {
      if (s.phase !== "playing" || s.pendingReaction) return;
      const actorIdx = s.players.findIndex((p) => p.id === pid);
      if (actorIdx !== s.currentIdx) return this.sendError(ws, "Jokeri sadece kendi turunda kullanabilirsin!");
      const p = s.players[actorIdx];
      if (!p.joker || p.jokerUsed) return this.sendError(ws, "Jokerini zaten kullandın!");
      const j = p.joker;
      let extraDesc = `${p.name} torbadan çektiği Jokeri devreye soktu!`;
      let extraDelta = 'JOKER AKTİF!';
      let targetObj = null;

      if (j.id === 'double_next') p.activeDoubleVaat = true;
      else if (j.id === 'double_dmg') p.activeDoubleDmg = true;
      else if (j.id === 'shield') p.activeShield = true;
      else if (j.id === 'mirror') p.activeMirror = true;
      else if (j.id === 'hidden_score') {
        p.hiddenScore = true;
        extraDesc = `${p.name} puanını 1 tur boyunca herkesten gizledi!`;
        extraDelta = '🤫 ??? GİZLİ';
      }
      else if (j.id === 'extra_move') p.maxMoves = 3;
      else if (j.id === 'reroll') {
        const cnt = Math.max(4, p.hand.length);
        p.hand = [];
        for (let i = 0; i < cnt; i++) p.hand.push(this.drawCard(i % 2 === 0 ? 'vaat' : 'kulis'));
        this.changeScore(p, 1, 'Joker Kabine Değişikliği');
      }
      else if (j.id === 'swap_hand') {
        const t = s.players.find((x) => x.id === msg.targetId && x.id !== p.id);
        if (!t) return this.sendError(ws, "Takas için geçerli bir rakip seçin!");
        targetObj = t;
        const tmp = p.hand;
        p.hand = t.hand;
        t.hand = tmp;
        extraDesc = `${p.name}, ${t.name} ile elindeki tüm kartları değiştirdi!`;
        extraDelta = '🎭 EL TAKASI!';
      }
      else if (j.id === 'reroll_gundem') {
        this.openNewGundem();
        extraDesc = `${p.name} gündemi iptal edip yeni gündem açtı: ${s.gundem.title}`;
        extraDelta = '📺 YENİ GÜNDEM!';
      }
      else if (j.id === 'magnet') {
        const others = s.players.filter((x) => x.id !== p.id);
        const visible = others.filter((x) => !x.hiddenScore);
        const basePool = visible.length >= 2 ? visible : (visible.length ? visible : others);
        const split = this.getTop2Split(basePool);
        let pool = [...split.definite];
        if (split.tiePool.length > split.pickCount) {
          const validIds = new Set(split.tiePool.map((x) => x.id));
          const reqIds = Array.isArray(msg.targetIds) ? [...new Set(msg.targetIds)].filter((id) => validIds.has(id)) : [];
          if (reqIds.length === split.pickCount) {
            pool.push(...split.tiePool.filter((x) => reqIds.includes(x.id)));
          } else if (p.isBot) {
            pool.push(...split.tiePool.slice(0, split.pickCount));
          } else {
            return this.sendError(ws, `En yüksek rakipler arasında eşitlik var! Lütfen ${split.pickCount} rakip seçin.`);
          }
        }
        let total = 0;
        const names = [];
        pool.forEach((o) => {
          const taken = -this.changeScore(o, -1, `Oy Mıknatısı (${p.name})`);
          if (taken > 0) { total += taken; names.push(o.name); }
        });
        if (total > 0) this.changeScore(p, total, 'Oy Mıknatısı');
        extraDesc = `${p.name}, ${names.length ? names.join(' & ') : 'rakipler'}den toplam +${total} Oy çekti!`;
        extraDelta = `+${total} OY`;
      }

      p.jokerUsed = true;
      this.trackMission(p, 'use_joker_1', 1);
      this.addLog(`🎟️ ${p.name}, "${j.title}" Jokerini kullandı!`);
      this.setLastEvent(j.ico, `JOKER: ${j.title}`, extraDesc, 'gundem', p.name, p.avatar || null, {
        cardId: j.id,
        targetName: targetObj ? targetObj.name : '',
        targetAvatar: targetObj ? (targetObj.avatar || null) : null,
        deltaText: extraDelta,
        soundKey: j.id,
      });
      this.checkWinner();
      await this.scheduleNextAlarm();
      this.save();
      this.broadcast();
      return;
    }

    if (msg.type === "play_card") {
      if (s.phase !== "playing" || s.pendingReaction) return;
      if (s.actionUnlockAt && Date.now() < s.actionUnlockAt) {
        return this.sendError(ws, "Tur geçişi bekleniyor, lütfen bekle!");
      }
      const actorIdx = s.players.findIndex((p) => p.id === pid);
      if (actorIdx !== s.currentIdx) return this.sendError(ws, "Henüz senin sıran değil!");
      const err = this.attemptPlayCard(actorIdx, msg.cardUid, msg.targetId || null, msg.targetIds || null);
      if (err) return this.sendError(ws, err);
      if (!s.pendingReaction && s.phase === "playing") {
        s.actionUnlockAt = Date.now() + TURN_LOCK_MS;
      }
      if (s.phase === "playing" && !s.pendingReaction && s.movesUsed >= (s.players[actorIdx].maxMoves || 2)) {
        this.endTurn();
      }
      await this.scheduleNextAlarm();
      this.save();
      this.broadcast();
      return;
    }

    if (msg.type === "react") {
      this.resolveReaction(pid, !!(msg.useIt ?? msg.use));
      if (s.phase === "playing" && !s.pendingReaction && s.movesUsed >= (s.players[s.currentIdx]?.maxMoves || 2)) {
        this.endTurn();
      }
      await this.scheduleNextAlarm();
      this.save();
      this.broadcast();
      return;
    }

    if (msg.type === "pass_draw") {
      if (s.phase !== "playing" || s.pendingReaction) return;
      if (s.actionUnlockAt && Date.now() < s.actionUnlockAt) {
        return this.sendError(ws, "Tur geçişi bekleniyor, 2 sn sabret!");
      }
      const actorIdx = s.players.findIndex((p) => p.id === pid);
      if (actorIdx !== s.currentIdx) return;
      if (s.movesUsed > 0 || s.passed) return;
      s.passed = true;
      s.players[actorIdx].hand.push(this.drawCard(Math.random() < 0.5 ? 'vaat' : 'kulis'));
      this.addLog(`🃏 ${s.players[actorIdx].name} pas geçti ve +1 kart çekti.`);
      this.endTurn();
      await this.scheduleNextAlarm();
      this.save();
      this.broadcast();
      return;
    }

    if (msg.type === "end_turn") {
      if (s.phase !== "playing" || s.pendingReaction) return;
      if (s.actionUnlockAt && Date.now() < s.actionUnlockAt) {
        return this.sendError(ws, "Tur geçişi bekleniyor, 2 sn sabret!");
      }
      const actorIdx = s.players.findIndex((p) => p.id === pid);
      if (actorIdx !== s.currentIdx) return;
      this.endTurn();
      await this.scheduleNextAlarm();
      this.save();
      this.broadcast();
      return;
    }

    if (msg.type === "rematch") {
      if (s.phase !== "finished") return;
      if (!Array.isArray(s.rematchVotes)) s.rematchVotes = [];
      if (!s.rematchVotes.includes(pid)) {
        s.rematchVotes.push(pid);
      }
      const humanIds = s.players.filter((p) => !p.isBot).map((p) => p.id);
      const validVotes = s.rematchVotes.filter((id) => humanIds.includes(id));
      s.rematchVotes = validVotes;
      if (validVotes.length >= humanIds.length || humanIds.length <= 1) {
        s.rematchVotes = [];
        this.startGame();
      }
      await this.scheduleNextAlarm();
      this.save();
      this.broadcast();
      return;
    }

    if (msg.type === "clear_avatar") {
      const p = s.players.find((x) => x.id === pid);
      if (p) {
        p.avatar = null;
        this.save();
        this.broadcast();
      }
      return;
    }
  }

  async webSocketClose() {
    this.broadcast();
  }

  async webSocketError() {
    this.broadcast();
  }
}

// ============ WORKER ROUTER ============
export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    if (url.pathname === "/api/public-rooms" && request.method === "GET") {
      const lobbyStub = env.GAME_ROOM.getByName("__PUBLIC_LOBBY__");
      return lobbyStub.fetch("https://internal/internal/public-rooms");
    }

    if (url.pathname === "/api/create-room" && request.method === "POST") {
      // Çakışma ihtimalini sıfıra indiren 5 haneli rastgele kod (crypto ile)
      const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
      const bytes = new Uint8Array(4);
      crypto.getRandomValues(bytes);
      const code = Array.from(bytes, (b) => chars[b % chars.length]).join("");
      return Response.json({ code });
    }

    if (url.pathname.startsWith("/ws/")) {
      const code = url.pathname.slice(4).replace(/[^a-zA-Z0-9]/g, "").toUpperCase().slice(0, 8);
      if (!code) return new Response("Invalid room code", { status: 400 });
      const stub = env.GAME_ROOM.getByName(code);
      return stub.fetch(request);
    }

    return env.ASSETS.fetch(request);
  },
};
