# Werbung auf Goalavo.com

Gäste und Free-Konten sehen eigene Hinweise links und rechts, sobald auf der Seite echte Inhalte stehen: Spiele, eine Tabelle, ein Verein, ein Spieler oder News. Pro und Elite nicht. Suche, KI, Tarife, Profil, Einstellungen, Admin, leere Seiten und Ladezustände bleiben ohne jede Werbung.

Google-Anzeigen stehen nicht in den Seitenleisten. Die kommen nur unter einen Nachrichtenartikel, der genug Text hat, und nur außerhalb Deutschlands, nachdem die Cookies zugestimmt wurden. Dafür muss in AdSense **Auto ads aus** sein. Anker, Vignette und automatische Seitenleisten setzt Google sonst selbst auf jede Adresse, auch auf Suche und Anmeldung. Genau das hat die Prüfung beanstandet.

Solange bei `adsense.client` und `adsense.slots.feed` in [ads.json](../ads.json) nichts steht, läuft unter dem Artikel keine Google-Anzeige. Die Seitenleisten bleiben Eigenwerbung oder ein späterer Sponsor, ohne Tracking.

## Google AdSense, nach der Anmeldung

1. Auf [adsense.google.com](https://www.google.com/adsense/) mit dem Goalavo-Konto anmelden. Impressum, Datenschutz und die Anleitungen unter `/anleitung/` stehen schon.
2. Auto ads, Anker und Vignette ausschalten. Den allgemeinen AdSense-Code nicht in den Kopf der Website setzen.
3. Einen Anzeigenblock für den Artikel anlegen. Die Slot-ID ist die Zahl im Code, zum Beispiel `1234567890`.
4. In `ads.json` eintragen: `client` ist `ca-pub-` plus die Publisher-ID. `slots.feed` ist die Zahl. `slots.left`, `slots.right` und `slots.board` bleiben leer.
5. In [ads.txt](../ads.txt) steht die Publisher-ID bereits.
6. Speichern und nach `main` schieben. Danach eine News-Meldung mit Text hart neu laden. Die Seitenleiste darf keine Google-Anzeige zeigen.

## Sponsor statt AdSense

1. Motiv nach `ads/` legen, zum Beispiel `partner.webp`. Für die Seitenplätze passen 300 × 600 Pixel.
2. In `ads.json` bei `packages.left` oder `packages.right` den Namen, die HTTPS-Zielseite, den Text und das Bild eintragen. Für Deutschland steht der Platz unter `betting.DE`, solange dort eine HTTPS-Adresse steht.
3. Eine Google-Slot-ID in `left` oder `right` wird ignoriert. Google läuft nur unter dem Artikel.
