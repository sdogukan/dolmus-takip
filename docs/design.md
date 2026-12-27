# Design

_A field marked **Repos:** applies only to those repositories; a field without the line is project-wide._

## Page List (Sitemap)

### Public pages

**Repos:** dolmus-takip

| # | Page | URL |
| --- | --- | --- |
| 1 | Ana adres — yönlendirme (no UI: no session → /giris; owner → /sahip; driver → /sofor; staff → /yonetim) | / |
| 2 | Araç girişi (vehicle login: plate + password, help text, privacy-notice link, version line) | /giris |
| 3 | Ekip girişi (staff login: username + password; '?oturum=bitti' adds the session-ended notice above the form) | /yonetim/giris |
| 4 | Aydınlatma metni (KVKK privacy notice: title, intro and seven numbered sections; reads no session, never redirects) | /aydinlatma-metni |

_Verified against src/app/page.tsx, src/app/giris/page.tsx, src/app/yonetim/giris/page.tsx and src/app/aydinlatma-metni/page.tsx. The root page only reads the session and redirects. Neither login page redirects a visitor who already has a session (only '/' does). Both login pages render the shared LoginForm and, below it, PrivacyNoticeLink ('Kişisel verilerin korunması: aydınlatma metni', a 48 px text button). The notice text is PRIVACY_NOTICE in src/lib/messages.ts, rendered as plain React text; its data-controller lines are bracketed placeholders ('[Veri sorumlusunun unvanı]', address, e-mail) that the code comment says are filled before release. src/proxy.ts only adds the CSP nonce headers to every request (matcher excludes _next/static, _next/image and favicon.ico) and contains no access logic, so every access rule lives in the pages themselves. /giris additionally renders a centred ds-hint version line below PrivacyNoticeLink ('Sürüm 0.1.0 · 3 saattir çalışıyor · Sunucu saati 09:07 · Saat dilimi: Europe/Istanbul · Ortam: production · Node: 24.11.0 · Platform: linux · Mimari: arm64', built by formatAppVersionLabel in src/lib/messages.ts). The version comes from src/lib/app-version.ts (server-only import of the root package.json); the other values come from ONE in-process call of the health/ready GET handler per request (src/app/giris/ready-uptime.ts readReadyVersionInfo; the browser never calls the ready endpoint and nothing is cached). serverTime is converted to Istanbul HH:MM at render time and does not tick in the browser; each value is validated and shown unchanged (never trimmed, mapped or replaced by a local default), an invalid or missing value drops only its own part, and a 503, throw or malformed body leaves just 'Sürüm {version}'. 'Platform' is the server's operating system, not the staff (platform) users._

### Admin pages

**Repos:** dolmus-takip

| # | Page | URL |
| --- | --- | --- |
| 1 | Şoför — Günlük kayıt (WorkEntryForm in driver mode: date, 'Kim çalıştı?', start/end time with 'Bitiş ertesi gün', gross, fuel, optional other expense, live share and hand-over card, 'Kaydet'; saved result with delivery badge, 'Yenile', 'Kaydı aç' and 'Başka bir çalışma kaydı gir'; 'Kayıtlarım' button-link below the form) | /sofor |
| 2 | Şoför — Kayıtlarım (DriverEntriesList: 'Kimin kayıtları?' picker, then that person's entries newest day first as whole-card links with day, time range · duration, 'Teslim edilecek tutar' and delivery badge; 'Daha fazla göster') | /sofor/kayitlar |
| 3 | Şoför — Kayıt detayı (WorkEntryEditForm in driver mode: 'Güncel kayıt' card with delivery status and 'Sürüm N', 'Yenile'; edit form only for today's pending entry; no confirm, correct or history control) | /sofor/kayitlar/:id |
| 4 | Sahip — Özet (header plate · owner name; tabs 'Özet' / 'Raporlar' / 'Şoförlerim'; '+ Çalışma kaydı gir'; OwnerSummary: 'Dönem' select, '← Önceki' / 'Sonraki →', period totals, 'Teslim alınan (onaylı)', pending entries) | /sahip |
| 5 | Sahip — Çalışma kaydı (WorkEntryForm in owner mode: 'Kayıt türü' 'Kendim çalıştım' / 'Şoför adına', nothing preselected) | /sahip/kayit/yeni |
| 6 | Sahip — Kayıt detayı ve teslim onayı (entry summary; 'Aldığım tutar (TL)' + 'Parayı aldım, tutar doğru' for a pending driver entry; 'Kaydı düzenle' for an unconfirmed entry or the 'Onaylanmış kaydı düzelt' correction; 'Geçmişi gör') | /sahip/kayitlar/:id |
| 7 | Sahip — Kayıt geçmişi (read-only WorkEntryHistory: 'Güncel kayıt' and 'Değişiklikler') | /sahip/kayitlar/:id/gecmis |
| 8 | Sahip — Raporlar (VehiclePeriodReport: 'Bu hafta' / 'Bu ay' / 'Bu yıl', previous/next, totals, 'Hesap dökümünü gör', 'Kişiler' and 'Gün gün' tabs) | /sahip/raporlar |
| 9 | Sahip — Şoförlerim (DriversManager in owner mode: add, rename, deactivate on this vehicle, link an existing person, inactive drivers on demand) | /sahip/soforler |
| 10 | Ekip — Yönetim ana ekranı (AdminSearch: 'Plaka veya işletme ara' + 'Durum' mirrored in the URL; '+ İşletme aç', 'İşlem geçmişi'; 'Ekip hesapları' for admins only) | /yonetim |
| 11 | Ekip — İşletme aç (business name + owner full name, 'İşletmeyi kaydet') | /yonetim/isletmeler/yeni |
| 12 | Ekip — İşletme detayı (name, owner rename or owner assignment, admin-only 'Adı anonimleştir', vehicle list with '+ Araç ekle', 'Aktiflik') | /yonetim/isletmeler/:id |
| 13 | Ekip — Araç ekle (form, or an explanation with 'İşletmeye dön' when the business is inactive or has no owner) | /yonetim/isletmeler/:id/araclar/yeni |
| 14 | Ekip — Araç bilgisi (support band, plate + badge, 'Şoförler' link, 'Araç bilgisi', 'Aktiflik', 'Şifre sıfırlama' at #sifre-sifirlama) | /yonetim/araclar/:id |
| 15 | Ekip — Araç şoförleri (DriversManager in staff mode: adds 'Şifre sıfırla', 'Tüm araçlarda pasife al', 'Kişiyi yeniden aktifleştir' and admin-only 'Adı anonimleştir') | /yonetim/araclar/:id/soforler |
| 16 | Ekip — Destek (support landing: band, 'Destek' heading, six links: '+ Çalışma kaydı gir', 'Özet', 'Raporlar', 'Şoförler', 'Araç bilgisi', 'Bu aracın işlem geçmişi') | /yonetim/araclar/:id/destek |
| 17 | Ekip — Sahip adına çalışma kaydı (WorkEntryForm in staff mode: 'Sahip çalıştı' / 'Şoför adına'; locked with the inactive-target notice) | /yonetim/araclar/:id/kayit/yeni |
| 18 | Ekip — Kayıt detayı, sahip adına onay ve düzeltme ('Güncel kayıt' card, 'Sahip adına alınan tutar' + 'Sahip adına teslimi onayla', open edit form for unconfirmed entries, correction for confirmed driver entries, 'Geçmişi gör') | /yonetim/araclar/:id/kayitlar/:entryId |
| 19 | Ekip — Kayıt geçmişi (same read-only history; inactive target: notice, reading allowed) | /yonetim/araclar/:id/kayitlar/:entryId/gecmis |
| 20 | Ekip — Araç özeti, destek modu (OwnerSummary for the target vehicle) | /yonetim/araclar/:id/ozet |
| 21 | Ekip — Araç raporları, destek modu (VehiclePeriodReport for the target vehicle) | /yonetim/araclar/:id/raporlar |
| 22 | Ekip — İşlem geçmişi (read-only audit list, optional vehicle or business filter with 'Filtreyi kaldır', 20 per page) | /yonetim/islem-gecmisi |
| 23 | Yönetici — Ekip hesapları (list incl. inactive accounts, '+ Hesap aç', 'Düzenle', 'Şifre sıfırla') | /yonetim/ekip |
| 24 | Yönetici — Ekip hesabı aç (username, full name, role, initial password) | /yonetim/ekip/yeni |
| 25 | Yönetici — Ekip hesabı detayı ('Hesap bilgisi', 'Aktiflik', 'Şifre sıfırlama') | /yonetim/ekip/:id |

_Verified against the 29 page.tsx files under src/app: 4 public (see Public pages) and these 25, which all read the session first (readPageSession, or readTeamPageContext for the team pages). Driver pages: no session → /giris, staff session → /yonetim, owner → /sahip, a driver session without a vehicle → /giris. Owner pages: no session → /giris, staff → /yonetim, driver → /sofor. Staff pages: no session → /yonetim/giris, vehicle sessions → /sahip or /sofor; an unknown vehicle, business or team account, an unknown or out-of-scope entry, or an entry of another vehicle under the URL → 404. Team-account pages: same redirects; a support user gets the page shell with 'Bu işlem için erişimin yok.' and no account data is read. Every page under /yonetim/araclar/:id derives the support target only from the vehicle id in the URL (getVehicleDetail) and renders TeamPageHeader plus SupportTargetHeader inside UnsavedChangesProvider; destek, kayit/yeni, kayitlar/:entryId, gecmis, ozet and raporlar show 'Araç veya işletme pasif; bilgiler okunabilir, değişiklik yapılamaz.' for an inactive vehicle or business, and the work-entry, confirmation and correction forms are then locked. In staff mode the shared client components send X-Target-Vehicle with every request and link entries to /yonetim/araclar/:id/kayitlar/:entryId. Hiding a control never replaces the server check: '+ Araç ekle' is shown only for an active business with an owner (the server also rejects an owner-less business with 422 'Bu işletmenin sahibi yok.'); 'Adı anonimleştir' is shown only when the session role is admin. Every page is one column capped at 35rem (560 px)._

## Wireframes

### Araç girişi — wireframe

**Repos:** dolmus-takip

```
Dolmuş Takip
Günlük hesabını kolayca kaydet

Plaka
[ 35 ABC 123                       ]
Şifre
[ •••••••••              ] [ Göster ]

[            Giriş yap             ]

Şifreni unuttuysan hesabını açan
ekipten yenisini iste.

Giriş yapamıyorsan hesabını açan
ekipten yardım al.

Kişisel verilerin korunması:
aydınlatma metni

--- staff variant: /yonetim/giris ---
(‹! Oturumun sona erdi. Yeniden giriş
 yap.›  only with ?oturum=bitti)
Ekip girişi
Kullanıcı adı
[                                  ]
Şifre
[ •••••••••              ] [ Göster ]
[            Giriş yap             ]
(same help text and privacy-notice link;
 no forgotten-password note)
```

_Notation in all wireframes: [ … ] button or input, ‹ … › status badge, +--+ card or panel, plain lines are text or links. Mobile layout; on wide screens the same centred column, max 480 px (max-w-[30rem]). LoginForm (src/app/_components/login-form.tsx): title 'Dolmuş Takip' (ds-title) with the subtitle only on the vehicle variant; 'Göster' is a separate secondary button beside the password field (aria-pressed, switches to 'Gizle'); 'Giriş yap' is the full-width 56 px primary button; the help text is centred secondary text; the forgotten-password note above it (vehicle variant only) looks the same; PrivacyNoticeLink is a text button._

### Araç girişi — notes

**Repos:** dolmus-takip

Container: centred column, max 480 px; side padding 16 px, 24 px from 640 px. Labels always visible above inputs.

Behaviour: no owner/driver choice; the server validates and normalises the plate (spacing, case); password managers allowed (autocomplete username / current-password); 'Göster'/'Gizle' toggles only the password; plate field autocapitalize characters, username field none.

States: idle; loading ('Giriş yapılıyor…' on the disabled button, announced politely, no parallel submit); field error from 422 ('Plakayı gir.', 'Plaka biçimi geçersiz.', 'Kullanıcı adını gir.', 'Şifreyi gir.'; red text with alert icon, aria-invalid + aria-describedby, focus moves to the first invalid field); wrong credentials ('Plaka veya şifre yanlış.' / 'Kullanıcı adı veya şifre yanlış.', role=alert error notice, form kept); 429 ('Çok fazla deneme. Lütfen biraz bekleyip tekrar dene.' or 'Sistem şu anda yoğun. Lütfen tekrar dene.'); network failure, unreadable body or 5xx ('Bağlantı kurulamadı. Tekrar dene.'); any other unmapped 4xx falls back to the server's error message.

Success: owner → /sahip, driver → /sofor, staff → /yonetim (full page navigation); stored client drafts of other scopes are cleared.

Staff variant (/yonetim/giris): title 'Ekip girişi', no subtitle, fields 'Kullanıcı adı' + 'Şifre'; ?oturum=bitti shows the warning notice 'Oturumun sona erdi. Yeniden giriş yap.' (used after an admin deactivates or resets their own account).

Both variants show the help text and the privacy-notice link (S1.6 AC7).

Vehicle variant only (task requirement): 'Şifreni unuttuysan hesabını açan ekipten yenisini iste.' sits directly below 'Giriş yap' and above the unchanged help text (wording and order user-approved). It is plain text, not a link or button, and takes no focus. It is always shown: tying it to an error or to the typed plate could reveal whether a plate is registered.

_Implemented in the shared LoginForm; texts from VEHICLE_LOGIN_RESULT_MESSAGES, VEHICLE_LOGIN_FIELD_MESSAGES, PLATFORM_LOGIN_RESULT_MESSAGES, PLATFORM_LOGIN_FIELD_MESSAGES, LOGIN_HELP_TEXT and VEHICLE_FORGOT_PASSWORD_TEXT (passed only by src/app/giris/page.tsx) in src/lib/messages.ts; plate validation in src/lib/plate.ts (validatePlate, normalizePlate) called by the vehicle-login use case._

### Şoför günlük kayıt — wireframe

**Repos:** dolmus-takip

```
[35 ABC 123]                [ Çıkış ]
Günlük kayıt

Çalışılan gün
[ 14.09.2026                       ]
14 Eylül 2026
Kim çalıştı?
[ Ahmet Yılmaz                   v ]
Başlangıç saati
[ 08:00                            ]
Bitiş saati
[ 17:30                            ]
[ ] Bitiş ertesi gün
Süre: 9 saat 30 dakika

Hasılat (TL)
[ 10.000,00                        ]
Mazot (TL)
[ 1.500,00                         ]
+------------------------------------+
| Diğer masraf (TL)                  |
| [ 300,00                         ] |
| Açıklama                           |
| [ Otopark                        ] |
| [ Masrafı kaldır ]                 |
+------------------------------------+
(closed: [ + Masraf ekle ])

+------------------------------------+
| Şoför payın (%20)      2.000,00 TL |
| Teslim edilecek tutar  6.200,00 TL |
+------------------------------------+

[              Kaydet              ]
[ Kayıtlarım ]
```

_WorkEntryForm (src/app/_components/work-entry-form.tsx) under VehiclePageHeader (plate chip + 'Çıkış') and the 'Günlük kayıt' title: 'Çalışılan gün' (native date input prefilled with the server-computed Istanbul date, formatted date below), 'Kim çalıştı?' (select starting at 'Adını seç'), 'Başlangıç saati', 'Bitiş saati', the 'Bitiş ertesi gün' checkbox (adds 'Bitiş: <date> <time>' when checked) and 'Süre: …'; the other expense opens in a card; the summary is a ds-card status region (#work-summary); 'Kaydet' is the full-width 56 px primary button; 'Kayıtlarım' is a secondary button-link to /sofor/kayitlar._

### Şoför günlük kayıt — notes

**Repos:** dolmus-takip

Fields: plate fixed; "Çalışılan gün" defaults to today's Istanbul date (editable, formatted date shown below); "Kim çalıştı?" starts at "Adını seç" and lists only the vehicle's selectable drivers; no free-text name or ID fields.

Time: "Başlangıç saati" and "Bitiş saati"; duration computed live ("Süre: 9 saat 30 dakika"); overnight work needs the explicit "Bitiş ertesi gün" checkbox, which shows "Bitiş: <date> <time>"; 0 < duration ≤ 24 h (K3). An end before the start without the checkbox → "Bitiş saati başlangıçtan önce. Ertesi gün bitiyorsa “Bitiş ertesi gün” kutusunu işaretle."

Money: gross and fuel required (explicit 0 allowed, empty → "Tutarı gir. Yoksa 0 yaz."); amounts are text fields with Turkish parsing (thousands dot, comma for kuruş, max 2 decimals, too-large amounts refused); summary shows "—" while inputs are invalid; single other expense + optional note (K6), note max 200 characters, a note without an amount is an amount error; removing a filled expense asks "Masraf kaldırılsın mı?" ("Kaldır" / "Vazgeç"); a negative hand-over shows the warning notice "Giderler hasılatı ve payı aşıyor; teslim edilecek tutar eksi görünür. Tutarları kontrol et." (K5).

Driver list states: loading ("Şoförler yükleniyor…" in the picker); empty ("Bu araçta seçilebilir şoför yok. Araç sahibinden şoför eklemesini iste.", picker disabled); list error with "Tekrar dene"; person no longer selectable on save → "Bu kişi artık bu araçta seçilemiyor. Liste yenilendi; adını yeniden seç."

Save states: saving ("Kaydediliyor…"); success after commit only; a double tap sends one request. Known not-sent (offline) → nothing sent, every field kept, "Bağlantı yok. Henüz kaydedilmedi." Unknown result → fields locked, warning notice "Kaydın sonucu kontrol ediliyor." + "Bağlantı gelince kendiliğinden tekrar kontrol edilir. Aynı kayıt yalnız bir kez oluşur."; the same request is re-checked automatically on page open and when the connection returns, and manually with "Sonucu şimdi kontrol et" (pressed offline → "Bağlantı yok. Sonuç bağlantı gelince kontrol edilecek."). Session ended → "Oturumun sona erdi. Yeniden giriş yap." with a "Yeniden giriş yap" link; the pending entry resolves after logging in to the same vehicle. Conflict with another attempt → "Bu kayıt başka bir denemeyle çakıştı. Bilgileri kontrol edip yeniden kaydet."; validation error under the field.

Draft + request_id persisted in localStorage for 24 h (F6); no offline queue (K7).

_Texts from WORK_ENTRY_MESSAGES and COMMON_SCREEN_MESSAGES in src/lib/messages.ts; time rules in evaluateWorkTime (src/lib/work-time.ts); amount parsing in parseTlAmount (src/lib/money.ts); 24 h TTL in CLIENT_STATE_TTL_MS (src/lib/client-state.ts); unknown-result handling in WorkEntryForm (readClientState on mount, canResolveUnknown, 'online' event, synchronous in-flight guard; after an attempt that may have arrived, 401/403/404 keep the form locked and only 422 and 409 REQUEST_ID_REUSED release it with a new requestId). Owner and staff forms use their own empty-list texts pointing to Şoförlerim / Şoförler._

### Kayıt sonucu — wireframe

**Repos:** dolmus-takip

```
Kaydedildi
Ahmet Yılmaz · 35 ABC 123
14 Eylül 2026 · 08:00–17:30

Teslim edilecek tutar     6.200,00 TL
‹◷ Henüz doğrulanmadı›
Mal sahibi parayı aldığında
burada görebileceksin.

[ Yenile ]
Kaydı aç
[ Başka bir çalışma kaydı gir ]

--- after "Yenile", once confirmed ---
Teslim edilecek tutar     6.200,00 TL
‹✓ Teslim doğrulandı›
Alınan tutar              6.000,00 TL
Doğrulama zamanı
             14 Eylül 2026 · 18:05
Sahip adına platform desteği
(only when staff confirmed; no username)

--- "Kaydı aç" → /sofor/kayitlar/:id ---
(see "Şoför kayıtları — wireframe")
```

_WorkEntryForm saved view: 'Kaydedildi' (success-coloured title, focused after save), '<name> · <plate>', '<date> · <HH:MM–HH:MM>' ('(ertesi gün)' when the end falls on the next Istanbul day), then WorkEntryDeliveryStatus: 'Teslim edilecek tutar' (owner kind: 'Giderlerden sonra kalan' with ‹– Onay gerekmiyor›), the status badge (status-badge.ts), the driver-only pending hint and, for a confirmed entry, 'Alınan tutar' and 'Doğrulama zamanı' on separate lines plus the support trace. 'Yenile' and 'Başka bir çalışma kaydı gir' are secondary buttons, 'Kaydı aç' a text link (workEntryDetailHref)._

### Kayıt sonucu — notes

**Repos:** dolmus-takip

Pending: ‹Henüz doğrulanmadı›. Confirmed: ‹Teslim doğrulandı› + received amount + confirmation time; short delivery shows expected 6.200 TL and verified 6.000 TL together.

Refresh: the saved result and the driver detail page read the entry once on open and again only via "Yenile" (one GET per press); no background polling. "Başka bir çalışma kaydı gir" exists only in the saved view, so it is never offered while a result is unknown.

Driver history scope: entries of the selected person on the same vehicle; unconfirmed edits only on the work day (K1). No "Kayıtlarım" privacy promise.

Open code change (recorded 2026-09-25): the driver's entry list is still titled "Kayıtlarım" (button-link on /sofor, page title, heading and the detail page's back link) and has no "Yenile" control. It must open under a non-personal name (e.g. "Araçtaki kayıtlar") and gain a "Yenile" button.

_The open change is the committed design's recorded decision ('Kayıtlarım adıyla bireysel gizlilik güvencesi verilmez.') and is still not implemented: WORK_ENTRY_MESSAGES.listTitle and listLink are 'Kayıtlarım' (src/lib/messages.ts), the /sofor/kayitlar page title is 'Kayıtlarım — Dolmuş Takip', /sofor/kayitlar/:id links back with '← Kayıtlarım', and DriverEntriesList loads on open and on person change only, with no 'Yenile'. The rest matches the code: WorkEntryDeliveryStatus renders expected, received and confirmation time on separate lines._

### Şoför kayıtları — wireframe

**Repos:** dolmus-takip

```
--- /sofor/kayitlar ---
[35 ABC 123]                [ Çıkış ]
← Günlük kayıt
Kayıtlarım

Kimin kayıtları?
[ Adını seç                      v ]

+------------------------------------+
| 14 Eylül 2026                      |
| 08:00 – 17:30 · 9 saat 30 dakika   |
| Teslim edilecek tutar: 6.200,00 TL |
| ‹◷ Henüz doğrulanmadı›             |
+------------------------------------+
(the whole card opens the entry)
[ Daha fazla göster ]

--- /sofor/kayitlar/:id ---
[35 ABC 123]                [ Çıkış ]
← Kayıtlarım
Kayıt detayı
+------------------------------------+
| Kayıt türü          Şoför çalıştı  |
| Çalışan              Ahmet Yılmaz  |
| Çalışılan gün       14 Eylül 2026  |
| Saat                 08:00 – 17:30 |
| Süre             9 saat 30 dakika  |
| Hasılat              10.000,00 TL  |
| Mazot                 1.500,00 TL  |
| Diğer masraf (Otopark)  300,00 TL  |
| Şoför payı            2.000,00 TL  |
| Teslim edilecek tutar 6.200,00 TL  |
| ‹◷ Henüz doğrulanmadı›             |
| Mal sahibi parayı aldığında        |
| burada görebileceksin.             |
| Sürüm 1                            |
+------------------------------------+
[ Yenile ]

Kaydı düzenle
(today's pending entry only: the daily
 fields, live summary and
 [      Değişiklikleri kaydet      ])
otherwise: Şoför olarak yalnız bugünün
henüz doğrulanmamış kaydını
düzenleyebilirsin.
```

_Added: the driver's list and detail pages had no wireframe of their own. /sofor/kayitlar renders VehiclePageHeader, the '← Günlük kayıt' back link, the 'Kayıtlarım' title and DriverEntriesList; each row is a ds-card-link (no separate 'Aç' button; WORK_ENTRY_MESSAGES.listOpen is unused). /sofor/kayitlar/:id renders '← Kayıtlarım', 'Kayıt detayı' and WorkEntryEditForm in driver mode (EntryDetail card with WorkEntryDeliveryStatus, 'Yenile'; the edit form is shown directly with the 'Kaydı düzenle' heading when canEditEntry allows)._

### Şoför kayıtları — notes

**Repos:** dolmus-takip

List: the picker lists the vehicle's selectable drivers; choosing one loads that person's visible entries newest day first, "Daha fazla göster" appends the next page, going back to "Adını seç" clears the list. Each card shows day, time range · duration, "Teslim edilecek tutar: …" and the badge (‹Henüz doğrulanmadı› / ‹Teslim doğrulandı› / ‹Onay gerekmiyor›).

List states: driver list loading ("Şoförler yükleniyor…" in the picker), no selectable driver ("Bu araçta seçilebilir şoför yok. Araç sahibinden şoför eklemesini iste."), driver-list error with "Tekrar dene"; entries loading ("Kayıtlar yükleniyor…"), error with "Tekrar dene", empty ("Bu kişi için görebileceğin kayıt yok.") only after a successful empty response. Each request aborts the previous one, so a stale response never overwrites the list; nothing is written to browser storage.

Detail: values read on the server (unknown, other-vehicle or K1-invisible entry → 404). "Yenile" reads the entry once per press, no automatic retry, an older version never replaces a newer one; failure keeps the last state with "Güncel kayıt okunamadı. Tekrar dene." or, on 401, "Oturumun sona erdi. Yeniden giriş yap." + "Yeniden giriş yap". The edit form opens only for today's pending entry; otherwise the read-only note above, or "Bu kayıt onaylanmış; buradan düzenlenemez." for a confirmed entry. No confirm, correct or history control.

_DriverEntriesList reads GET /api/v1/drivers and GET /api/v1/work-entries?workerPersonId= (ordered by work date, newest first, in src/server/usecases/work-entries/queries.ts); WorkEntryEditForm.refreshDriverStatus and readOnlyNote; texts from WORK_ENTRY_MESSAGES and ERROR_CODE_MESSAGES.ENTRY_CONFIRMED._

### Sahip çalışma kaydı — wireframe

**Repos:** dolmus-takip

```
[35 ABC 123]                [ Çıkış ]
← Özet
Çalışma kaydı

Kayıt türü
[ Kendim çalıştım | Şoför adına ]
Çalışan: Görkem Kaya · Mal sahibi

Çalışılan gün, Başlangıç saati, Bitiş
saati, Hasılat (TL), Mazot (TL) and
[ + Masraf ekle ]: as in the daily form

+------------------------------------+
| Şoför payı                 0,00 TL |
| Giderlerden sonra kalan 8.200,00 TL|
| Kendi çalışmanda şoför payı        |
| ayrılmaz.                          |
+------------------------------------+
[              Kaydet              ]

--- "Şoför adına" ---
Kim çalıştı?
[ Şoförü seç                     v ]
+------------------------------------+
| Şoför payı (%20)       2.000,00 TL |
| Teslim edilecek tutar  6.200,00 TL |
+------------------------------------+

--- staff: /yonetim/araclar/:id/kayit/yeni ---
dogukan · Yönetici           [ Çıkış ]
(sticky support band)
← Destek
Çalışma kaydı
(‹! Araç veya işletme pasif; …› → form locked)
Kayıt türü
[ Sahip çalıştı | Şoför adına ]
(owner kind note: Sahibin çalışmasında
 şoför payı ayrılmaz.)
```

_Segmented control (ds-seg, aria-pressed) sets the work kind; nothing is preselected and the summary card appears only after a kind is chosen. The owner kind shows 'Çalışan: <owner> · Mal sahibi' and no person picker; the driver kind shows 'Kim çalıştı?' with the 'Şoförü seç' placeholder._

### Sahip çalışma kaydı — notes

**Repos:** dolmus-takip

"Kendim çalıştım" ("Sahip çalıştı" in staff mode) shows the owner's person; share 0; the saved result shows "Kaydedildi", "Giderlerden sonra kalan" and ‹Onay gerekmiyor›; no received-amount field; later edits via "Kaydı düzenle" → "Değişiklikleri kaydet" without a confirmation.

"Şoför adına" opens the active-driver picker and applies 20%; the vehicle owner is never offered as a driver; switching kind clears the chosen person; no kind chosen → "Kayıt türünü seç."; empty picker → "Bu araçta seçilebilir şoför yok. Şoförlerim ekranından şoför ekle." (staff: "… Şoförler ekranından şoför ekle.").

States as in the daily form (saving, unknown result, validation, session expired). Staff: an inactive vehicle or business locks the whole form under the inactive-target notice; requests carry X-Target-Vehicle.

_Kind rules: driver kind applies share_bps 2000; owner kind 0 and status not_required (src/server/usecases/work-entries). Owner-mode texts from WORK_ENTRY_MESSAGES (ownerWorked, staffOwnerWorked, ownerPersonEmpty, staffPersonEmpty, workTypeInvalid)._

### Sahip özeti — wireframe

**Repos:** dolmus-takip

```
[35 ABC 123] · Görkem Kaya  [ Çıkış ]
  Özet   |  Raporlar  |  Şoförlerim
 ======
[       + Çalışma kaydı gir        ]

Dönem
[ Bu ay                          v ]
[ ← Önceki ]         [ Sonraki → ]

1–30 Eylül 2026
+------------------------------------+
| Hasılat               20.000,00 TL |
| Mazot                  3.000,00 TL |
| Diğer masraf             600,00 TL |
| Şoför payı             2.000,00 TL |
| Hesaplanan kalan      14.400,00 TL |
+------------------------------------+
Teslim alınan (onaylı)    6.000,00 TL
Yalnız doğruladığın şoför teslimleri

Henüz doğrulanmayan kayıtlar
(1–30 Eylül 2026)
+------------------------------------+
| Ahmet Yılmaz                       |
| 14 Eylül 2026 · 08:00–17:30        |
| Teslim edilecek tutar: 6.200,00 TL |
| ‹◷ Henüz doğrulanmadı›             |
| [ Kaydı aç ]                       |
+------------------------------------+
(or: Bu dönemde bekleyen kayıt yok.)
```

_src/app/sahip/page.tsx: VehiclePageHeader with ownerName, a visually hidden 'Özet' h1, the 'Sahip bağlantıları' nav as ds-tabs ('Özet' aria-current), the '+ Çalışma kaydı gir' primary button-link and OwnerSummary; totals in the ds-sum panel. The page renders inside VehiclePageShell (side menu from 1024 px, bottom bar below); the content stays one column (max 560 px), and two-column summary cards from 768 px are planned in the separate tablet/desktop task (see Responsive breakpoints)._

### Sahip özeti — notes

**Repos:** dolmus-takip

Period: "Dönem" select (Bu hafta / Bu ay / Bu yıl, "Bu ay" on open) plus "← Önceki" / "Sonraki →" moving one period with the server's bounds; the range text is the section heading; all figures belong to that period.

Totals: Hasılat, Mazot, Diğer masraf, Şoför payı, Hesaplanan kalan; then "Teslim alınan (onaylı)" with "Yalnız doğruladığın şoför teslimleri".

Pending list "Henüz doğrulanmayan kayıtlar (<range>)": the period's pending entries as cards (person, date · time range, expected hand-over, badge, "Kaydı aç"), "Daha fazla göster"; never labelled "Borçlu" or "Ödenmedi"; "Bu dönemde bekleyen kayıt yok." when none; a failed next page keeps the loaded cards and turns the button into "Tekrar dene"; a pending-list failure keeps the loaded totals.

Navigation: three tabs fit phone width; "Çıkış" is a labelled secondary button.

States: loading ("Kayıtlar yükleniyor…", no amounts), truly empty ("Bu dönemde kayıt yok."), report failed ("Rapor yüklenemedi. Tekrar dene." + "Tekrar dene"), session ended ("Oturumun sona erdi. Yeniden giriş yap." + "Giriş sayfasına git"); amounts are re-read on every visit, including a return from the back/forward cache.

Scope: only the logged-in vehicle (K2). Staff see the same component on /yonetim/araclar/:id/ozet (requests carry X-Target-Vehicle, "Kaydı aç" goes to the staff entry page, the login link to /yonetim/giris).

_OwnerSummary reads GET /api/v1/reports/summary and mounts the pending list (GET /api/v1/work-entries?period&date&status=pending) keyed by period and server start date; each request has its own AbortController; nothing is kept in browser storage. Texts: REPORT_MESSAGES.summary and COMMON_SCREEN_MESSAGES._

### Kayıt detayı ve teslim onayı — wireframe

**Repos:** dolmus-takip

```
--- owner: /sahip/kayitlar/:id (pending) ---
[35 ABC 123]                [ Çıkış ]
← Özet
Kayıt detayı

Ahmet Yılmaz · 35 ABC 123
14 Eylül 2026 · 08:00–17:30
‹◷ Henüz doğrulanmadı›
+------------------------------------+
| Hasılat               10.000,00 TL |
| Mazot                  1.500,00 TL |
| Diğer masraf (Otopark)   300,00 TL |
| Şoför payı             2.000,00 TL |
| Beklenen teslim        6.200,00 TL |
+------------------------------------+
Aldığım tutar (TL)
[ 6.000,00                         ]
Beklenenden 200,00 TL az.
[    Parayı aldım, tutar doğru     ]
Kaydı düzenle
Geçmişi gör

--- after confirmation ---
‹✓ Teslim doğrulandı›
(amount card as above)
+------------------------------------+
| Alınan tutar           6.000,00 TL |
| Doğrulama zamanı                   |
|              14 Eylül 2026 · 18:05 |
| Sahip adına platform desteği ·     |
| destek.ayse  (only if staff did it)|
+------------------------------------+
Kaydı düzenle
Geçmişi gör

--- "Kaydı düzenle" on a confirmed entry ---
Onaylanmış kaydı düzelt
(daily fields with the server's values)
+------------------------------------+
| Şoför payı (%20)       2.000,00 TL |
| Yeni beklenen teslim   6.200,00 TL |
+------------------------------------+
Aldığım tutar (TL)
[ 6.000,00                         ]
Beklenenden 200,00 TL az.
[         Düzelt ve onayla         ]
[ Vazgeç ]

--- staff: /yonetim/araclar/:id/kayitlar/:entryId ---
destek.ayse · Destek         [ Çıkış ]
+------------------------------------+
| Destek: Görkem işletmesi           |
| Araç: 35 ABC 123 · Sahip: Görkem   |
| İşlemi yapan: destek.ayse (Destek) |
| [ Hedefi değiştir ]                |
+------------------------------------+
← Destek
Kayıt detayı
+------------------------------------+
| Kayıt türü          Şoför çalıştı  |
| Çalışan / Çalışılan gün / Saat /   |
| Süre / Hasılat / Mazot / (Diğer    |
| masraf) / Şoför payı               |
| Teslim edilecek tutar  6.200,00 TL |
| ‹◷ Henüz doğrulanmadı›             |
| Sürüm 1                            |
+------------------------------------+
Sahip adına alınan tutar
[ 6.000,00                         ]
Beklenenden 200,00 TL az.
[    Sahip adına teslimi onayla    ]
Kaydı düzenle
(edit form open: daily fields, live
 summary, [ Değişiklikleri kaydet ])
Geçmişi gör
after confirmation: ‹✓ Onaylandı› in the
card, then Alınan tutar, Doğrulama
zamanı and "Sahip adına platform
desteği · destek.ayse"; "Kaydı düzenle"
opens the correction form with "Sahip
adına alınan tutar" and
[ Düzelt ve onayla ]

--- "Geçmişi gör": /sahip/kayitlar/:id/gecmis
    (staff: …/kayitlar/:entryId/gecmis) ---
[35 ABC 123]                [ Çıkış ]
← Kayıt detayı
Kayıt geçmişi
+------------------------------------+
| Güncel kayıt                       |
| Çalışan              Ahmet Yılmaz  |
| Çalışılan gün       14 Eylül 2026  |
| Saat                  08:00–17:30  |
| Süre / Hasılat / Mazot / (Diğer    |
| masraf) / Şoför payı               |
| Teslim edilecek tutar  6.200,00 TL |
| Alınan tutar           6.000,00 TL |
| ‹✓ Onaylandı›                      |
| Sürüm 2                            |
+------------------------------------+
Değişiklikler
+------------------------------------+
| Kayıt oluşturuldu                  |
| Sürüm 1 · 14 Eylül 2026 · 17:40    |
| Şoför oturumu · 35 ABC 123         |
+------------------------------------+
| Teslim doğrulandı       ‹✓ Güncel› |
| Sürüm 2 · 14 Eylül 2026 · 18:05    |
| destek.ayse · Destek               |
| Sahip adına Görkem Kaya            |
| Sahip adına platform desteği ·     |
| destek.ayse                        |
| Alınan tutar: 6.000,00 TL          |
+------------------------------------+
```

_Owner page (src/app/sahip/kayitlar/[id]/page.tsx): '← Özet', 'Kayıt detayı', WorkEntryEditForm in owner mode = OwnerEntrySummary (section-title '<person> · <plate>', date · range, badge, amount card ending with 'Beklenen teslim' or 'Giderlerden sonra kalan'), WorkEntryConfirmPanel, then a 'Kaydı düzenle' text button (edit form for an unconfirmed entry, WorkEntryCorrectForm for a confirmed driver entry); 'Geçmişi gör' link at the bottom in every state. Staff page: TeamPageHeader, sticky SupportTargetHeader, '← Destek', the EntryDetail 'Güncel kayıt' card with 'Sürüm N', the confirm/correct components in on-behalf mode (labels without '(TL)'), and the edit form shown directly for an unconfirmed entry. History page: WorkEntryHistory; each row shows title (+ ‹Güncel› on the current confirmation), 'Sürüm N · <Istanbul time>', the actor, the on-behalf line, the support trace (staff confirmations) and 'Alınan tutar: …'; a confirmation raises the entry version, so its row carries the new version._

### Kayıt detayı ve teslim onayı — notes

**Repos:** dolmus-takip

First confirmation: the received field is prefilled with the expected amount until the user types (prefill is not confirmation); received ≥ 0 and explicit; a negative expected hand-over leaves the field empty with the negative-remainder warning.

After confirmation: "Teslim doğrulandı", received amount and time. A staff confirmation on behalf of the owner shows "Sahip adına platform desteği · <username>" to the owner and staff, and "Sahip adına platform desteği" without the username to the driver. An owner's own confirmation shows no separate actor line on the detail page; the history shows it as "Sahip oturumu · <plate>". The driver cannot confirm or edit a confirmed entry.

Correct-and-confirm is one operation; the received amount is not auto-synced to the new expected amount; person/date change moves the entry to the new period; driver↔owner kind change closed (K4, 422 "Kayıt türü sonradan değiştirilemez."). "Vazgeç" with unsaved values asks "Değişiklikler silinsin mi?" ("Sil ve kapat" / "Düzeltmeye dön").

Unconfirmed edit: "Değişiklikleri kaydet" (does not claim cash received); success "Değişiklikler kaydedildi".

States: saving ("Onaylanıyor…", "Düzeltiliyor…", "Kaydediliyor…"), success ("Kayıt düzeltildi ve onaylandı."), conflict 409 ("Bu kayıt değişmiş. Güncel halini açıp tekrar kontrol et." with "Güncel değerleri yükle" / "Benim değerlerimle devam et"), validation, unknown result (fields locked; "Kaydın sonucu kontrol ediliyor." + "Sonucu şimdi kontrol et", or the edit/correction unknown-result texts; the frozen body is re-sent with the same requestId, also after a reload), unauthorized.

_WorkEntryConfirmationView (src/server/usecases/work-entries/queries.ts) carries actor { kind platform_user, username } for owner and staff sessions and only { kind } for driver sessions; WorkEntryConfirmPanel prints WORK_ENTRY_MESSAGES.supportTrace only when a username is present; WorkEntryDeliveryStatus prints supportTraceAnonymous for the driver; WorkEntryHistory adds the trace to staff confirmation rows next to '<username> · Yönetici|Destek' and 'Sahip adına <owner name>', and shows an owner confirmation as 'Sahip oturumu · <plate>'._

### Raporlar — wireframe

**Repos:** dolmus-takip

```
[35 ABC 123]                [ Çıkış ]
← Özet
Raporlar

[ Bu hafta | Bu ay* | Bu yıl ]
[ ← Önceki ]         [ Sonraki → ]

1–30 Eylül 2026
Hesaplanan kalan       14.400,00 TL
Girilen masraflar ve şoför payı
düşüldükten sonra kalan tutar.
Teslim alınan (onaylı)  6.000,00 TL
Yalnız onaylanmış şoför teslimlerinin
toplamı.
Bu tutarlar dönemin tamamındaki araç
toplamıdır; günlük kayıt
süzgeçlerinden etkilenmez.
+------------------------------------+
| Hesap dökümünü gör               v |
+------------------------------------+
(open: Hasılat, Mazot, Diğer masraf,
 Şoför payı, Toplam süre, Çalışılan
 gün, Kayıt sayısı)

  Kişiler  |  Gün gün
 =========
+------------------------------------+
| Ahmet Yılmaz                       |
| 9 saat 30 dakika · 1 gün ·         |
| 1 çalışma                          |
| Hasılat 10.000,00 TL ·             |
| Pay 2.000,00 TL                    |
| [ Ayrıntıyı gör ]                  |
+------------------------------------+
| Görkem Kaya  Mal sahibi            |
| 8 saat · 1 gün · 1 çalışma         |
| Hasılat 10.000,00 TL · Pay 0,00 TL |
| [ Ayrıntıyı gör ]                  |
+------------------------------------+

--- "Ayrıntıyı gör" ---
[ ← Kişilere dön ]
Ahmet Yılmaz
9 saat 30 dakika · 1 gün · 1 çalışma
Hasılat / Mazot / Diğer masraf / Pay /
Hesaplanan kalan
Kayıtlar
(card: date, time range · duration,
 Hasılat … · Pay …, Hesaplanan kalan: …,
 badge, [ Kaydı aç ])
[ Daha fazla göster ]

--- "Gün gün" ---
Günlük kayıtları filtrele
Kişi
[ Tüm kişiler                    v ]
Teslim durumu
[ Tüm durumlar                   v ]
(card: date, person, time range,
 Hasılat: …, Teslim edilecek tutar: …,
 Teslim alınan: … (confirmed only),
 badge, [ Kaydı aç ])
[ Daha fazla göster ]
```

_'*' marks the selected segment (aria-pressed). VehiclePeriodReport (src/app/_components/vehicle-period-report.tsx) renders the ds-seg period control, previous/next buttons, the range heading, remainder and received with their help texts, the scope note, the 'Hesap dökümünü gör' details card and the 'Rapor bölümü' tablist (ds-tabs, 'Kişiler' selected on open); PeoplePeriodReport and DailyEntriesReport render the cards. Cards at every width, no tables; 320 px no-horizontal-scroll is checked in tests/e2e/owner-reports.spec.ts and staff-reports.spec.ts._

### Raporlar — notes

**Repos:** dolmus-takip

Period: segmented "Bu hafta / Bu ay / Bu yıl" ("Bu ay" on open) and "← Önceki" / "Sonraki →"; the range text and the previous/next anchors come only from the server's period bounds; old totals are never shown under a new heading while loading.

"Hesaplanan kalan" is explained as remainder after entered costs and driver shares, not profit or cash on hand; "Teslim alınan (onaylı)" as the sum of confirmed driver hand-overs; the vehicle totals ignore the daily filters.

Persons ("Kişiler", open by default): one card per person with duration, distinct work days, entry count, gross and share; grouped by person id, so a renamed person stays one card and inactive persons keep their history; the detail lists that person's entries with paging; changing the period closes an open detail.

Day by day ("Gün gün"): "Kişi" (people of the same period's person report) and "Teslim durumu" filters under "Günlük kayıtları filtrele"; cards newest day first with date, person, time range, gross, expected hand-over, received amount (confirmed only), badge and "Kaydı aç"; "Daha fazla göster". A filter change re-reads only the list; a period change resets filters and paging.

States per part: loading ("Rapor yükleniyor…", "Kişiler yükleniyor…", "Kişi ayrıntısı yükleniyor…", "Günlük kayıtlar yükleniyor…"), empty period ("Bu dönemde kayıt yok."), empty lists ("Bu dönemde kişi kaydı yok.", "Bu dönem ve süzgeçler için kayıt yok."), error ("Rapor yüklenemedi. Tekrar dene." + "Tekrar dene"), session ended ("Oturumun sona erdi. Yeniden giriş yap." + "Giriş sayfasına git"). A return from the back/forward cache re-reads the report.

Support mode (/yonetim/araclar/:id/raporlar): same component; requests carry X-Target-Vehicle, entry links go to the staff entry page, the login link to /yonetim/giris.

_Period reports scope; F17 defines the vehicle work day. Person grouping by work_entries.person_id in src/server/usecases/reports/people-period.ts; texts in REPORT_MESSAGES (src/lib/messages.ts)._

### Şoförlerim — wireframe

**Repos:** dolmus-takip

```
--- owner: /sahip/soforler ---
[35 ABC 123]                [ Çıkış ]
← Özet
Şoförlerim

[ + Şoför ekle ]
  Ad soyad
  [ Ahmet Yilmaz                   ]
  Benzer adlı kayıtlı kişi var: Ahmet
  Yılmaz. Yeni kişi açmak yerine
  aşağıdan bağlayabilirsin.
  [ Şoförü kaydet ]
  Kayıtlı kişiyi bağla
  Ahmet Yılmaz       [ Bu araca bağla ]

Aktif şoförler
Ahmet Yılmaz                ‹• Aktif›
[ Düzenle ] [ Bu araçta pasife al ]
Anonim kişi 7F3A            ‹• Aktif›
Ad, kişisel veri silme talebiyle
anonimleştirildi; değiştirilemez.
[ Bu araçta pasife al ]
(none: Bu araç için şoför eklenmemiş.)

[ Pasif şoförleri göster ]
  Pasif şoförler
  Ali Kaya                  ‹○ Pasif›
  [ Yeniden aktifleştir ]

--- "Düzenle" ---
Ad soyad
[ Ahmet Yılmaz                     ]
Bu kişinin eski kayıtları da yeni
adıyla görünür.
[ Kaydet ] [ Vazgeç ]

--- staff: /yonetim/araclar/:id/soforler ---
dogukan · Yönetici           [ Çıkış ]
(sticky support band)
← Araç
Şoförler
35 ABC 123 · Görkem işletmesi ·
Sahip: Görkem Kaya
(same add panel and lists, plus per row:)
Ahmet Yılmaz                ‹• Aktif›
[ Düzenle ] [ Bu araçta pasife al ]
Şifre sıfırla  (→ vehicle #sifre-sifirlama)
[ Tüm araçlarda pasife al ]  (red outline;
  dialog lists affected plates)
[ Adı anonimleştir ]  (admin only)
person inactive everywhere:
Kişi tüm araçlarda pasif.
[ Kişiyi yeniden aktifleştir ]
```

_DriversManager (src/app/_components/drivers-manager.tsx). Owner mode: '+ Şoför ekle' primary toggle with 'Ad soyad' and 'Şoförü kaydet', a similar-name note and the 'Kayıtlı kişiyi bağla' list; 'Aktif şoförler' rows with name + badge, 'Düzenle' and 'Bu araçta pasife al' (both secondary); 'Pasif şoförleri göster' / 'Pasif şoförleri gizle'; an owner sees 'Kişi tüm araçlarda pasif. Ekipten aktifleştirilmesini iste.' for a globally inactive person. Staff mode adds the 'Şifre sıfırla' link, 'Tüm araçlarda pasife al' (danger outline, ConfirmDialog 'Kişiyi tüm araçlarda pasife al' listing affected vehicles, solid red 'Pasife al'), 'Kişiyi yeniden aktifleştir' and, for an admin session only, 'Adı anonimleştir' (secondary) behind a ConfirmDialog with PERSON_ANONYMIZE_MESSAGES. An anonymised row offers neither 'Düzenle' nor anonymisation; the owner screen never offers anonymisation. Typed-but-unsent names and open row operations count as unsaved changes for 'Hedefi değiştir'._

### Şoförlerim — notes

**Repos:** dolmus-takip

Add: full-name form; reuse an existing person in scope ("Bu araca bağla") instead of duplicating; the similar-name note never auto-merges; no national ID or login account.

Edit: rename with the note "Bu kişinin eski kayıtları da yeni adıyla görünür."; "Kaydet" / "Vazgeç".

"Bu araçta pasife al" closes only this vehicle's assignment; "Yeniden aktifleştir" restores it with the same person.

F3 warning after deactivation: "Ortak şoför şifresi hâlâ geçerli. Erişimi tamamen kesmek için ekipten şifre sıfırlama isteyin."

States: empty list ("Bu araç için şoför eklenmemiş.", "Pasif şoför yok."), saving ("Kaydediliyor…"), validation, conflict, unknown result ("Kaydın sonucu kontrol ediliyor." + "Tekrar kontrol et"), unauthorized; staff: "Kişi tüm araçlarda pasife alındı. Etkilenen araçlar: …", "Kişinin adı anonimleştirildi.".

_Implemented in DriversManager; texts from DRIVER_SCREEN_MESSAGES and PERSON_ANONYMIZE_MESSAGES (src/lib/messages.ts) and literals in drivers-manager.tsx._

### Yönetim ana ekranı ve destek alanı — wireframe

**Repos:** dolmus-takip

```
dogukan · Yönetici           [ Çıkış ]
Yönetim              [ + İşletme aç ]
İşlem geçmişi
Ekip hesapları            (admin only)

Plaka veya işletme ara
[ 35abc                            ]
Durum
[ Hepsi                          v ]
  (Hepsi / Aktif / Pasif)

+------------------------------------+
| Görkem işletmesi         ‹• Aktif› |
| 35 ABC 123                         |
| Sahip: Görkem Kaya                 |
| [ Destek ekranını aç ]             |
| [ Araç bilgisi ]                   |
+------------------------------------+
[ Daha fazla göster ]

(empty query → business cards, each a
 link to the business:
 Görkem işletmesi          ‹• Aktif›
 Sahip: Görkem Kaya · 1 araç)
("1 sonuç listelendi." is announced to
 screen readers only)

--- support area: /yonetim/araclar/:id/destek ---
dogukan · Yönetici           [ Çıkış ]
+------------------------------------+  (sticky)
| Destek: Görkem işletmesi           |
| Araç: 35 ABC 123 · Sahip: Görkem   |
| Kaya                               |
| İşlemi yapan: dogukan (Yönetici)   |
| [ Hedefi değiştir ]                |
+------------------------------------+
Destek
(‹! Araç veya işletme pasif; bilgiler
 okunabilir, değişiklik yapılamaz.›)
[ + Çalışma kaydı gir ]
[ Özet ]
[ Raporlar ]
[ Şoförler ]
[ Araç bilgisi ]
[ Bu aracın işlem geçmişi ]
```

_/yonetim (src/app/yonetim/page.tsx + admin-search.tsx, ADMIN_SEARCH_MESSAGES): TeamPageHeader 'username · role' + 'Çıkış', h1 'Yönetim' with the '+ İşletme aç' primary button-link, 'İşlem geçmişi' link, 'Ekip hesapları' text button for admins only, then the search field and 'Durum' select. Vehicle result cards list business, plate, 'Sahip: …', 'İşletme pasif' when relevant and the badge, with two secondary actions (stacked on phone, side by side from 640 px). /yonetim/araclar/:id/destek: SupportTargetHeader (ds-target band, sticky top-0), h1 'Destek', the inactive-target notice and six secondary button-links. The committed design's 'Kayıtlar' element is not offered on the support page; there is no vehicle entry-list page for staff._

### Yönetim ana ekranı ve destek alanı — notes

**Repos:** dolmus-takip

Header shows username · role label (Yönetici/Destek) and "Çıkış". Search: "Plaka veya işletme ara" (max 100 characters) and "Durum" (Hepsi / Aktif / Pasif), both mirrored in the URL (?q=, ?active=). An empty query lists business cards (name, "Sahip: …" or "Sahipsiz", vehicle count, badge); a query lists vehicle cards (business, plate, owner, "İşletme pasif" when relevant, badge) with "Destek ekranını aç" and "Araç bilgisi". No page or endpoint deletes a vehicle.

Support target (business, vehicle + owner, acting staff user) is a band on every /yonetim/araclar/:id page, sticky from 1024 px; "Hedefi değiştir" returns to /yonetim, and when a form on the page has unsaved changes it first asks "Değişiklikleri bırakıp çık?" ("Kaydedilmemiş değişiklikler silinir ve yönetim ana ekranına dönülür.", "Bırakıp çık" / "Vazgeç") and then clears this vehicle's drafts.

Customer-facing trace: "Sahip adına platform desteği · <username>"; never implies staff physically received cash.

Layout: from 1024 px a sticky side menu (İşletmeler, İşlem geçmişi, Ekip hesapları for admins) beside the content, below 1024 px a fixed bottom bar; the content itself stays one column (max 560 px, no cap from 1024 px on /yonetim). Two-column cards and staff tables belong to the separate tablet/desktop task (see Responsive breakpoints).

States: loading ("Yükleniyor…"), no results ("Sonuç yok."), no business yet ("Henüz işletme yok."), error notice with "Tekrar dene", paging "Daha fazla göster"; inactive target: "Araç veya işletme pasif; bilgiler okunabilir, değişiklik yapılamaz." (reads allowed, writes locked); session expired → /yonetim/giris.

_Inactive-target rule from T1.5. SupportTargetHeader.handleChangeTarget / handleLeave (clearVehicleDrafts); AdminSearch syncs the URL with history.replaceState; no DELETE route handler exists under src/app/api._

### İşletme oluşturma / düzenleme — wireframe

**Repos:** dolmus-takip

```
dogukan · Yönetici           [ Çıkış ]
İşletme aç
İşletme adı ve mal sahibinin ad soyadını
gir. Kişisel araç giriş hesabı bu adımda
oluşturulmaz.

İşletme adı
[ Görkem işletmesi                 ]
Sahibin ad soyadı
[ Görkem Kaya                      ]
‹i Görkem işletmesi işletmesinin
   sahibi: Görkem Kaya›
[         İşletmeyi kaydet         ]

--- /yonetim/isletmeler/:id ---
dogukan · Yönetici           [ Çıkış ]
Görkem işletmesi            ‹• Aktif›
Mal sahibi: Görkem Kaya

İşletme adı
Ad
[ Görkem işletmesi                 ]
[ Adı kaydet ]

Mal sahibi
Ad soyad
[ Görkem Kaya                      ]
[ Adı kaydet ]
[ Adı anonimleştir ]     (admin only)

Araçlar (1)           [ + Araç ekle ]
35ABC123                         Aktif
(none: Bu işletmede araç yok.)

Aktiflik
İşletmeyi pasifleştirmek bu işletmedeki
tüm araçların oturum erişimini keser.
Geçmiş kayıtlar silinmez.
[ İşletmeyi pasifleştir ]  (red outline;
  confirm dialog)

--- owner-less business ---
Mal sahibi
Bu işletmenin henüz sahibi yok. Aynı
işletmede tanımlı aktif bir kişiyi seç
veya yeni sahip ad soyadı gir.
( ) Mevcut kişi  [ Ali Kaya · Aktif · … v ]
( ) Yeni sahip   [ Ad soyad             ]
[ Sahibi kaydet ]

--- "Adı anonimleştir" dialog ---
Kişinin adını anonimleştir
Görkem Kaya adı kalıcı olarak "Anonim
kişi …" biçiminde değişir. Bu işlem geri
alınamaz ve ad bir daha değiştirilemez.
Çalışma ve para kayıtları, raporlar ve
işlem geçmişi silinmez.
[          Anonimleştir            ]
[             Vazgeç               ]

--- anonymised owner ---
Mal sahibi
Anonim kişi 7F3A
Ad, kişisel veri silme talebiyle
anonimleştirildi; değiştirilemez.
```

_Create: src/app/yonetim/isletmeler/yeni/page.tsx renders only TeamPageHeader and NewBusinessForm (no back link): title, intro, 'İşletme adı', 'Sahibin ad soyadı', the info notice once a field is filled, and the 'İşletmeyi kaydet' primary button; unknown result → 'Kaydın sonucu kontrol ediliyor.' + 'Tekrar kontrol et'. Detail: BusinessDetailForm sections 'İşletme adı', 'Mal sahibi' (rename, or OwnerAssignSection when owner-less), 'Araçlar (N)' (rows link to /yonetim/araclar/:id and show the plate in its normalised form), 'Aktiflik'. Name fields and their 'Adı kaydet' buttons stack on phone and sit side by side from 640 px. 'Adı anonimleştir' is a secondary button for admins only (canAnonymize); its ConfirmDialog confirms with the primary button; the dialog stacks its buttons on phone, confirm first. An anonymised owner is shown read-only with PERSON_ANONYMIZE_MESSAGES.anonymizedNote._

### İşletme oluşturma / düzenleme — notes

**Repos:** dolmus-takip

Create requires name + owner full name; the draft and its request_id are kept for replay (useStoredDraft); 422 shows field errors; the submit button reads "Kaydediliyor…" while saving.

Edit: each section sends its own PATCH with the current version; same-value PATCH → 422 "Değişiklik yok."; owner assignment only when owner-less (existingPersonRef must be an active person of this business, or a new full name); no transfer (K8).

Deactivate/reactivate behind ConfirmDialog ("İşletmeyi pasifleştir", solid red "Pasifleştir"); deactivation revokes the business's sessions immediately; reactivation text: "İşletme tekrar aktif olur. …".

States: saving, success, validation, conflict 409, unknown result ("Kaydın sonucu kontrol ediliyor." + "Tekrar kontrol et", version frozen), unauthorized.

_Implemented T2.1; server rules in src/server/usecases/admin-businesses/update-business.ts (no-change 422, active-person check, revokeSessionsForBusinessSync); E2E tests/e2e/admin-businesses.spec.ts._

### Araç oluşturma / düzenleme — wireframe

**Repos:** dolmus-takip

```
dogukan · Yönetici           [ Çıkış ]
Araç ekle
Görkem işletmesi · Sahip: Görkem Kaya

Plaka
[ 35 ABC 123                       ]
Marka / model
[ Ford Transit                     ]
Yıl
[ 2019                             ]
Hat / durak notu
[                                  ]
Not
[                                  ]
Sahip şifresi
[ ••••••••               ] [ Göster ]
Şoför şifresi
[ ••••••••               ] [ Göster ]
[           Aracı kaydet           ]

(business inactive or owner-less:
 "Araç ekle" + "İşletme pasif; araç
 eklemeden önce yeniden aktifleştir." or
 "Bu işletmenin sahibi yok; önce sahip
 ata." + [ İşletmeye dön ])

--- edit: /yonetim/araclar/:id ---
dogukan · Yönetici           [ Çıkış ]
+------------------------------------+
| Destek: Görkem işletmesi           |
| Araç: 35 ABC 123 · Sahip: Görkem   |
| Kaya                               |
| İşlemi yapan: dogukan (Yönetici)   |
| [ Hedefi değiştir ]                |
+------------------------------------+
35 ABC 123                  ‹• Aktif›
Görkem işletmesi · Sahip: Görkem Kaya
Şoförler

Araç bilgisi
Marka / model
[ Ford Transit                     ]
Yıl
[ 2019                             ]
Hat / durak notu
[                                  ]
Not
[                                  ]
[ Bilgiyi kaydet ]

Aktiflik
Aracı pasifleştirmek sahip ve şoför
oturum erişimini keser. Geçmiş kayıtlar
silinmez.
[ Aracı pasifleştir ]  (red outline;
  confirm dialog)

Şifre sıfırlama
Görkem işletmesi · 35 ABC 123
[ ( ) Mal sahibi şifresi           ]
[ ( ) Şoför şifresi                ]
Yalnız seçtiğin erişimin açık oturumları
kapatılır; diğer erişim etkilenmez.
Yeni şifre
[ ••••••••               ] [ Göster ]
[ Şifreyi sıfırla ]
```

_Create: new-vehicle-form.tsx (title, '<business> · Sahip: <owner>', stacked fields Plaka, Marka / model, Yıl, Hat / durak notu, Not, 'Sahip şifresi' / 'Şoför şifresi' with Göster/Gizle, full-width 'Aracı kaydet'; unknown result with 'Tekrar kontrol et'); the page shows the explanation instead when the business is inactive or owner-less. Edit: /yonetim/araclar/:id renders the sticky SupportTargetHeader above vehicle-detail-form.tsx (plate h1 + badge, business/owner line, 'Şoförler' link, 'Araç bilgisi' with 'Bilgiyi kaydet', plate not editable, 'Aktiflik' with 'Aracı pasifleştir' / 'Aracı yeniden aktifleştir' behind a confirm dialog) and password-reset-section.tsx (#sifre-sifirlama: choice rows 'Mal sahibi şifresi' / 'Şoför şifresi', hint, 'Yeni şifre', 'Şifreyi sıfırla'; inactive target → only 'Araç veya işletme pasif; şifre sıfırlanamaz.'). The info section and a typed-but-unsent new password count as unsaved changes, so 'Hedefi değiştir' asks 'Değişiklikleri bırakıp çık?'._

### Araç oluşturma / düzenleme — notes

**Repos:** dolmus-takip

Vehicles are created from the business page; plate uniqueness conflict shown on the form ("Bu plaka zaten kayıtlı."); owner and driver passwords must differ; existing passwords never shown.

Password reset is per role, names the business and plate, warns that only the chosen access's sessions close; success: "<plate> · <access> değiştirildi. Bu erişimin açık oturumları kapatıldı. Yeni şifreyi müşteriye WhatsApp üzerinden kendin ilet; uygulama otomatik mesaj göndermez."; the new password must differ from the other role's ("Yeni şifre diğer rolün şifresiyle aynı olamaz.").

Active toggle explains the affected access; deactivation keeps history. Owner cannot edit vehicle info (K2).

States: saving, validation, plate conflict, confirm dialog for deactivation, unknown result ("Kaydın sonucu kontrol ediliyor." + "Tekrar kontrol et"), unauthorized.

_Implemented in new-vehicle-form.tsx, vehicle-detail-form.tsx and password-reset-section.tsx; password rules in src/server/auth/vehicle-password.ts and the admin-vehicles use cases; WhatsApp hand-over per the product owner's answer (F14)._

### Ekip hesapları ve işlem geçmişi — wireframe

**Repos:** dolmus-takip

```
dogukan · Yönetici           [ Çıkış ]
← Yönetim
Ekip hesapları          [ + Hesap aç ]

+------------------------------------+
| destek.ayse                        |
| Ayşe Kaya · Destek · Aktif         |
| Düzenle   Şifre sıfırla            |
+------------------------------------+
(none: Henüz ekip hesabı yok.)

--- /yonetim/ekip/yeni ---
← Ekip hesapları
Ekip hesabı aç
Kullanıcı adı, ad soyad, yetki ve ilk
şifreyi gir. Şifreyi kişiye kendin ilet;
uygulama mesaj göndermez.
Kullanıcı adı
[ destek.ayse                      ]
3–32 karakter; harf, rakam, nokta, alt
çizgi ve tire.
Ad soyad
[ Ayşe Kaya                        ]
Yetki
[ (•) Destek                       ]
[ ( ) Yönetici                     ]
Şifre
[ ••••••••               ] [ Göster ]
[            Hesabı aç             ]

--- /yonetim/ekip/:id ---
← Ekip hesapları
destek.ayse                 ‹• Aktif›
Ayşe Kaya · Destek
Hesap bilgisi
Ad soyad
[ Ayşe Kaya                        ]
Yetki
[ (•) Destek                       ]
[ ( ) Yönetici                     ]
[ Bilgiyi kaydet ]
Aktiflik
Hesap pasifleşince kişinin açık
oturumları kapanır ve yeniden giriş
yapamaz. Geçmiş kayıtlar silinmez.
[ Hesabı pasifleştir ]  (red outline;
  confirm dialog)
Şifre sıfırlama
Sıfırlama kişinin açık oturumlarını
kapatır.
Yeni şifre
[ ••••••••               ] [ Göster ]
[ Şifreyi sıfırla ]

--- /yonetim/islem-gecmisi ---
dogukan · Yönetici           [ Çıkış ]
← Yönetim
İşlem geçmişi
Filtre: 35 ABC 123 · Görkem işletmesi
Filtreyi kaldır
+------------------------------------+
| 21 Eyl 2026 14:05 · Görkem         |
| işletmesi · 35 ABC 123             |
| Araç bilgisi değişti               |
| İşlemi yapan: dogukan (Yönetici)   |
| Hat / durak                        |
| Önce: Konak Sonra: Alsancak        |
+------------------------------------+
(team-account rows add "Ekip hesabı:
 <username>"; on-behalf rows add
 "Sahip adına: <name>"; creations show
 "Önceki değer yok (yeni kayıt).")
[ Daha fazla göster ]
```

_/yonetim/ekip (TEAM_USER_MESSAGES): '← Yönetim', 'Ekip hesapları', '+ Hesap aç', cards with username and '<full name or Ad soyad yok> · <role> · Aktif/Pasif' (status as coloured text, not a badge), 'Düzenle' and 'Şifre sıfırla' text links (→ /yonetim/ekip/:id#sifre-sifirlama). /yonetim/ekip/yeni (NewTeamUserForm) and /yonetim/ekip/:id (TeamUserDetailForm + TeamUserPasswordResetSection: conflict banner with 'Güncel halini aç', self-deactivation and self-reset warnings, success text naming the account and the manual hand-over; a self-deactivation or self-reset lands on /yonetim/giris?oturum=bitti). Role choice rows list Destek first (TEAM_ROLES). /yonetim/islem-gecmisi (audit-history.tsx, AUDIT_MESSAGES): no free-text filter; ?vehicleId= (linked from the support page) or ?businessId= shows 'Filtre: …' with 'Filtreyi kaldır'; each entry shows '<Istanbul time> · <business> · <plate>', the action label, 'İşlemi yapan: <username> (<role>)' (vehicle sessions as '<access> oturumu · <plate>'), then per changed field its label and 'Önce: … Sonra: …'; 20 per page._

### Ekip hesapları ve işlem geçmişi — notes

**Repos:** dolmus-takip

Team accounts: admin only; fields username, full name, role (Destek / Yönetici), active, new password/reset; reset and deactivation close the user's open sessions; the app sends no message, the admin hands the password over.

Audit history: time, target, action, real staff user, on-behalf-of, before/after values per field; secrets never displayed; 20 per page with "Daha fazla göster".

States: loading ("Yükleniyor…"), empty ("Henüz işlem kaydı yok.", "Henüz ekip hesabı yok."), error with "Tekrar dene", validation, conflict, unknown result ("Kaydın sonucu kontrol ediliyor." + "Tekrar kontrol et"), unauthorized (a support user sees "Bu işlem için erişimin yok." on the team-account pages).

_Permission matrix: 'Ekip hesabı/yetkisi yönetme — Yalnız platform yöneticisi'; enforced on the pages by readTeamPageContext.isAdmin._

### Aydınlatma metni — wireframe

**Repos:** dolmus-takip

```
Kişisel Verilerin Korunması
Aydınlatma Metni

Dolmuş Takip, dolmuşların günlük
hasılat, gider, şoför payı ve teslim
hesabını tutar. Bu metin, 6698 sayılı …
KVKK m.10 uyarınca … anlatır.

1. Veri sorumlusu
Veri sorumlusu: [Veri sorumlusunun
unvanı]
Adres: [Veri sorumlusunun adresi]
İletişim: [Başvuru e-posta adresi]

2. İşlenen kişisel veriler
Uygulamada şu veriler tutulur:
• Ad soyad: …
• … (6 items)

3. İşleme amaçları
4. Toplama yöntemi ve hukuki sebep
5. Aktarım
6. Saklama süresi
7. Hakların ve başvuru yolu
• … (9 rights)
Başvurunu yazılı olarak … gönderebilirsin;
hesabını açan ekipten de yardım
alabilirsin.
Başvurular en geç 30 gün içinde ücretsiz
olarak sonuçlandırılır (KVKK m.13).
```

_Added: the public notice page had no wireframe. src/app/aydinlatma-metni/page.tsx renders PRIVACY_NOTICE: ds-title h1, the intro, and per section a ds-section-title h2, paragraphs, an optional bulleted list and closing paragraphs; one column, max 560 px; no header, no back link._

### Aydınlatma metni — notes

**Repos:** dolmus-takip

Access: public; reads no session and never redirects, so a visitor without an account can open it.

Entry point: the "Kişisel verilerin korunması: aydınlatma metni" text button at the bottom of /giris and /yonetim/giris (48 px touch target); return is by the browser's back action.

Content: single source PRIVACY_NOTICE (title, intro, sections 1–7); the data-controller title, address and e-mail are bracketed placeholders filled by the service provider before release; retention section states that a deletion request anonymises the name while records, amounts and history stay.

States: static text only; no loading, empty or error state.

_PRIVACY_NOTICE and its comment in src/lib/messages.ts; PrivacyNoticeLink in src/app/_components/privacy-notice-link.tsx; 320 px layout covered by tests/e2e/privacy-notice.spec.ts._

### Günlük faaliyet özeti — content scope

**Repos:** dolmus-takip

Day totals for the logged-in vehicle only: Hasılat, Mazot, Diğer masraf, Şoför payı and the remaining amount (Hesaplanan kalan); no per-vehicle comparison in the first version

_Decided by the product owner in the Blueprint tab, answering the open content-scope question for the on-screen daily activity summary of the business owner. The first version reuses the existing access and permission rules unchanged: a vehicle session carries businessId, vehicleId and plate, report.read for an owner covers only the session's own vehicle, and staff requests need X-Target-Vehicle and are never widened to the whole business. It must not replace OwnerSummary (/sahip) or VehiclePeriodReport (/sahip/raporlar). A side-by-side per-vehicle comparison is left to a later decision, because it needs a new business-wide owner access and authorization design. Not implemented: no daily summary screen exists and REPORT_PERIOD_KINDS is week|month|year with no day period; readVehiclePeriodReportForScope already computes Hasılat, Mazot, Diğer masraf, Şoför payı and Hesaplanan kalan per vehicle for a period. No test covers the summary yet. The day boundary is decided in 'Günlük faaliyet özeti — day boundary' (00:00 Europe/Istanbul, each entry on its start work_date)._

### Günlük faaliyet özeti — day boundary

**Repos:** dolmus-takip

Calendar day ending at 00:00 Europe/Istanbul; each entry counts on its start work_date, as in Özet and Raporlar; a shift past midnight is not split; no per-business shift-closing setting

_Decided by the product owner in the Blueprint tab, answering the open day-boundary question for the daily activity summary, whose first-version content is decided in 'Günlük faaliyet özeti — content scope'. Every work entry stores work_date (TEXT YYYY-MM-DD, workEntries in src/server/data/schema.ts), the Europe/Istanbul calendar day of its start (WORK_TIME_ZONE in src/lib/work-time.ts), plus start/end time; 'Bitiş ertesi gün' (endsNextDay) lets a shift end on the next calendar day while the entry stays on its start work_date. readVehiclePeriodReportForScope selects work_date >= start AND work_date < next, and GET /reports/summary resolves its default anchor date with istanbulToday(); the daily summary must apply the same work_date rule to a single day so its figures match OwnerSummary (/sahip) and VehiclePeriodReport (/sahip/raporlar). No shift-closing time is introduced: the businesses table has none and this decision needs none. Not implemented: REPORT_PERIOD_KINDS is week|month|year with no day period, and no test covers the daily summary yet._

## Design System

### Color palette

**Repos:** dolmus-takip

Source: the "Dolmuş Takip" design system — petrol blue, Atkinson Hyperlegible Next, one light theme.
page #F3F6F7 · surface #FFFFFF · surface-muted #E8EEF0 (segmented-control track, disabled buttons and inputs, neutral and inactive badges, tab hover)
text #0F2A33 (15.01:1 on white; ≥ 12.64:1 on every surface) · text-secondary #4B616A (≥ 5.50:1 on page, surface, surface-muted, primary-soft)
input-border #6E838C (3.66:1 on page, 3.97:1 on surface; control borders) · divider #D4DEE2 (decorative only and disabled-input borders, never an active form border)
primary #0F5168 — the only brand colour, carries actions only (the one primary button of a form, links, selected tab and segment, focus); on-primary #FFFFFF (8.76:1) · primary-hover #0A3E50 · primary-soft #E0EEF3 (support band, info notices, selected choice row, 'Güncel' badge)
success #14663F on #E3F3EA (6.09:1; filled badge with white text 7.00:1) · warning #8A4A00 on #FCEFD9 (6.04:1) · error #B3261E on #FCEBEA (5.67:1; white on error 6.54:1)
focus ring: 2 px white gap + 3 px #0F5168 (≥ 8.07:1 on page and surface) · scrim #0F2A33 at 60 % (dialog backdrop)

_WCAG AA (text ≥ 4.5:1, control borders and focus ≥ 3:1) verified by src/lib/contrast.test.ts, which also checks that the tested values equal the src/app/globals.css tokens; the listed ratios were recomputed from the token values. Red only for errors and irreversible actions, never for balances or debts; pending vs confirmed also differ in lightness and icon (light amber + clock vs filled green + check), not hue alone. The owner-summary totals (ds-sum) and the amount cards (#work-summary and entry details, ds-card) use --color-surface with the card shadow. --color-scrim is defined but .ds-dialog::backdrop hard-codes the same value (rgb(15 42 51 / 0.6))._

### Typography

**Repos:** dolmus-takip

Font: Atkinson Hyperlegible Next (variable 200–800, SIL OFL 1.1 — src/app/fonts/OFL.txt), self-hosted through next/font/local and served from the app's own origin (CSP font-src 'self'); no third-party font service; fallback "Atkinson Hyperlegible Next" (locally installed copy), then system-ui, -apple-system, "Segoe UI", sans-serif.

Scale: helper 16/24 400 · label 18/24 600 · body/input 18/28 400 · button 18/24 700 · section 22/30 700 · page title 28/36 700 · key amount 32/40 700. Nothing below 16 px; inputs at 18 px so iOS does not zoom.

Tabular numerals for amounts; Turkish formatting "6.200,00 TL"; no all-caps headings; long Turkish words wrap (overflow-wrap: break-word). The font has no ← → or ₺ glyphs: arrows in labels fall back to the system font, amounts always use "TL".

_Text styles in use: ds-title (page h1), ds-section-title, ds-card-title, ds-label, ds-error-text and ds-error-icon (src/app/globals.css). ds-hint (helper 16/24) and ds-amount-key (key amount 32/40) are defined but unused; helper lines use Tailwind text-base with the secondary colour and amounts text-lg. Only text-base and text-lg size utilities occur in src/app. Glyph coverage was read from the bundled font's cmap: ←, → and ₺ are missing; Turkish letters, ·, – and … are present._

### Spacing

**Repos:** dolmus-takip

Base unit 4 px; tokens space-1 4 · space-2 8 · space-3 12 · space-4 16 · space-6 24 · space-8 32 · space-12 48 (names match the Tailwind scale; ds-* classes use the tokens, pages use the equivalent Tailwind utilities).

Page side padding 16 px on phone, 24 px from 640 px (px-4 sm:px-6); page blocks 24–32 px apart (gap-6 / gap-8); form fields 24 px apart; business, vehicle and team detail sections 40 px apart (gap-10); card lists 8–12 px apart; card padding 16 px.

Controls ≥ 48 px high (--control-min-height 3rem); primary form button 56 px (--primary-min-height 3.5rem via ds-btn-lg); standalone text links 48 px high (ds-link-block, ds-btn-text).

_Above the WCAG 24 px minimum target size by product choice._

### Border radius

**Repos:** dolmus-takip

radius-sm 6 px (badge, plate chip) · radius-control 10 px (buttons, fields, choice rows, segmented control, tab top corners) · radius-card 16 px (cards, notices, amount summary, support band, dialog).

_Soft but not round; no pill shapes. Segmented-control buttons use radius-control − 4 px inside their track; checkboxes and radios (ds-check) keep the native shape with the petrol accent colour._

### Component patterns

**Repos:** dolmus-takip

Buttons (ds-btn): primary filled petrol, one per form (form submits use ds-btn-lg, 56 px); secondary outlined petrol on white ('Çıkış', 'Göster', 'Yenile', list actions such as 'Kaydı aç'); text button (underlined petrol) for link-like actions ('Kaydı düzenle', 'Ekip hesapları', the privacy-notice link); danger outlined red only for the deactivation triggers 'Aracı pasifleştir', 'İşletmeyi pasifleştir', 'Hesabı pasifleştir' and 'Tüm araçlarda pasife al' ('Bu araçta pasife al' and 'Adı anonimleştir' are secondary); danger-solid only as the confirm button of those deactivation dialogs (the anonymisation dialog confirms with the primary button). Disabled = surface-muted with secondary text.

Links (ds-link, ds-link-block): back links ('← Özet', '← Destek', '← Kayıt detayı'), 'Geçmişi gör', 'Şoförler', 'İşlem geçmişi'; standalone links are 48 px high.

Inputs (ds-input): label above, 2 px input-border; focus = petrol border + focus ring; error = red border (aria-invalid) and a red error text with an alert icon linked via aria-describedby; selects carry a chevron icon; placeholders do not replace labels; money labels carry the unit ('Hasılat (TL)').

Choices: 2–3 short options as a segmented control (ds-seg, aria-pressed buttons: 'Bu hafta / Bu ay / Bu yıl' on reports, 'Kendim çalıştım / Şoför adına', 'Sahip çalıştı / Şoför adına'); radio lists as bordered choice rows (ds-choice-row: 'Yetki', 'Mal sahibi şifresi / Şoför şifresi'); page sections as tabs (ds-tabs: owner nav 'Özet / Raporlar / Şoförlerim' with aria-current, report tablist 'Kişiler / Gün gün' with aria-selected). The owner summary picks its period with a 'Dönem' select.

Cards (ds-card): white on the page background with a hairline shadow, no coloured left border; report, pending and person cards run title → info → amount → status badge → explicit secondary action ('Kaydı aç', 'Ayrıntıyı gör'); the driver's entry list and the staff business search make the whole card a visible link (ds-card-link: hover tint, focus ring).

Status (ds-badge): 'Henüz doğrulanmadı' light amber + clock · 'Teslim doğrulandı' and 'Onaylandı' filled green + check · 'Onay gerekmiyor' grey + dash · 'Aktif' light green + dot · 'Pasif' grey + ring · 'Güncel' petrol-soft + check. The team-account list shows Aktif/Pasif as coloured text.

Notices (ds-notice): tone from background and icon (info, success, warning, error); text always color-text. Screens map error codes to Turkish texts and do not show the server's message, except the login form, which falls back to it for an unmapped 4xx code.

Amount summary (ds-sum): owner-summary totals as label/amount rows separated by dividers, amounts right-aligned with tabular numerals; other amount panels are ds-card blocks with justified rows.

Header (ds-header): plate chip (ds-plate; '· <owner name>' on /sahip) or 'username · role', and 'Çıkış'; pages under /yonetim/araclar/:id add the support band (ds-target, primary-soft; sticky from 1024 px).

Modal: ConfirmDialog (native dialog opened with showModal, ds-dialog, max 448 px) only for short decisions; cancel label defaults to 'Vazgeç'; buttons stack on phone and sit side by side from 640 px.

Focus visible everywhere through one base :focus-visible rule; status changes are announced through role=status / aria-live regions.

_Shared components live in src/app/_components (LoginForm, ConfirmDialog, LogoutButton, TeamPageHeader, VehiclePageHeader, SupportTargetHeader, UnsavedChangesProvider, the work-entry, report and driver components); the design-system classes live in src/app/globals.css (@layer components) and are combined with Tailwind utilities for layout. Delivery-status badge mapping: src/app/_components/status-badge.ts. The approved rule 'sticky bars never hide focus' and its implementation state are recorded in the Sticky support band focus field._

### Sticky support band focus

**Repos:** dolmus-takip

Sticky bars never hide the focused control: on every /yonetim/araclar/:id page a keyboard user moving focus must never land on a control covered by the sticky support band.

_Approved by the product owner in the Blueprint tab; matches the committed design rule 'sticky bars never hide focus' (WCAG 2.2 SC 2.4.11 Focus Not Obscured). Current implementation: SupportTargetHeader is sticky only from 1024 px (lg:sticky lg:top-0 lg:z-10); controls inside .ds-admin-content carry scroll-margin-block var(--space-6) at the top and var(--admin-nav-space) at the bottom (src/app/globals.css), which keeps them clear of the phone bottom navigation bar but reserves only 24 px, less than the band's height, at the top. No e2e test checks a focused control against the band._

### Responsive breakpoints

**Repos:** dolmus-takip

- base 320 px — single column, no horizontal scroll; form max 560 px, login form max 480 px
- sm 640 — minor layout refinements
- md 768 — two-column summary cards
- lg 1024 — staff side menu / tables
- xl 1280 — content capped at ~1120 px

_Decided by the product owner in the Blueprint tab: the committed breakpoints stay as the target, and the tablet and desktop layouts are built in a separate task that revisits the screens and their tests. Current code, the gap that task closes: every authenticated page uses the shared shell (.ds-admin-shell through TeamPageShell for staff and VehiclePageShell for owner and driver), capped at --content-max-width 70rem (1120 px); from 1024 px a 13.5rem sticky side menu sits beside the content, below 1024 px the same navigation is a fixed bottom bar (tests/e2e/role-navigation.spec.ts at 320, 390 and 1280 px). The content column stays at --form-max-width 35rem (560 px), except the TeamPageShell wide option (/yonetim, /yonetim/ekip, /yonetim/islem-gecmisi), which drops that cap from 1024 px; the admin search puts its status filter beside the query from 1024 px. Not implemented: md 768 two-column summary cards, staff tables (no table element in src/app) and any 768 px or 1280 px media query. Login pages stay at 30rem (480 px). sm 640 refinements in code: shell and page side padding 24 px, panel padding, dialog buttons side by side. Breakpoints are visual only; no device-based permissions._

### Animation

**Repos:** dolmus-takip

No decorative animation, carousels or charts in v1. Only 120 ms colour transitions on buttons, segmented-control buttons and link cards, plus a 120 ms chevron rotation on the expandable breakdown card; tabs and plain cards have none; prefers-reduced-motion turns them off (0.01 ms). 200% zoom is checked on the login screen.

_Transitions in src/app/globals.css: .ds-btn, .ds-seg-btn, .ds-card-link (colour) and details.ds-card > summary::after (transform). The committed design also expects main actions to stay usable at 200% zoom and enlarged fonts everywhere; in code this is backed by one e2e check of the login screen at 640×1136 with deviceScaleFactor 2 (tests/e2e/login-accessibility.spec.ts) and by 320 px no-horizontal-scroll checks in ten e2e specs; enlarged system fonts are not tested._

## Framework Config

### Framework Config

**Repos:** dolmus-takip

/* src/app/globals.css (Tailwind CSS 4.3.3 via @tailwindcss/postcss 4.3.3; postcss.config.mjs has only that plugin, no tailwind.config) */
@import "tailwindcss";

:root { /* design tokens */
  colour: --color-page, --color-surface, --color-surface-muted, --color-text, --color-text-secondary, --color-input-border, --color-divider, --color-primary(-hover|-soft), --color-on-primary, --color-focus, --color-success(-surface), --color-on-success, --color-warning(-surface), --color-error(-surface), --color-scrim;
  type: --font-body (var(--font-atkinson) first), --font-size-body 1.125rem, --line-height-body 1.75rem;
  spacing: --space-unit, --space-1 … --space-12; radius: --radius-sm, --radius-control, --radius-card;
  shadow: --shadow-card, --shadow-overlay, --focus-ring; size: --control-min-height, --primary-min-height, --form-max-width, --login-max-width, --content-max-width;
  icons: --ds-icon-* (data: SVG masks; CSP img-src allows data:)
}
@layer base { html text-size-adjust 100%; body: page colour, Atkinson 18/28, overflow-wrap: break-word; one :focus-visible ring for a, button, input, select, textarea, summary, [tabindex]; checkbox/radio accent-color petrol; ::selection primary-soft }
@media (prefers-reduced-motion: reduce) { transitions and animations 0.01 ms }
@layer components { ds-btn(-primary|-secondary|-text|-danger|-danger-solid|-lg), ds-link, ds-link-block, ds-input, ds-check, ds-check-label, ds-choice-row, ds-seg / ds-seg-btn, ds-tabs / ds-tab, ds-card(-link), ds-sum / ds-sum-row / ds-sum-amount, ds-notice(-info|-success|-warning|-error|-noicon), ds-badge(-pending|-confirmed|-neutral|-active|-inactive|-current), ds-plate, ds-header / ds-header-who / ds-header-role, ds-target, ds-dialog, text styles ds-title, ds-section-title, ds-card-title, ds-label, ds-hint, ds-amount-key, ds-error-text, ds-error-icon }

/* src/app/layout.tsx — next/font/local loads src/app/fonts/AtkinsonHyperlegibleNext-Variable.woff2 (weight 200 800, display swap) as --font-atkinson on <html lang="tr">. */

_Token names are unchanged from the first version, so components keep reading var(--…); Tailwind utilities remain for layout (flex, gap, margins, widths) and sit above the component layer. No Tailwind @theme block exists in src, so the tokens are not exposed as Tailwind theme utilities; pages reference them through arbitrary values such as max-w-[var(--form-max-width)] and text-[var(--color-text-secondary)]._
