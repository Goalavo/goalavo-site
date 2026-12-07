# Werbung auf Goalavo.com

Gäste und Free-Konten sehen Werbung. Pro und Elite nicht. Auf KI, Tarifen, Profil und Einstellungen gibt es keine Werbung.

Solange bei `adsense.client` in [ads.json](../ads.json) nichts steht, laufen die eigenen Plätze links und rechts. Die sind Eigenwerbung oder ein späterer Sponsor, ohne Tracking.

## Google AdSense, nach der Anmeldung

1. Auf [adsense.google.com](https://www.google.com/adsense/) mit dem Goalavo-Konto anmelden. Die Seite muss Impressum und Datenschutz haben. Beides steht schon.
2. In AdSense unter Datenschutz die Nachrichten für den Europäischen Wirtschaftsraum einschalten. Das ist der Einwilligungsdialog. Ohne den darf Google in Deutschland keine personalisierte Werbung ausspielen.
3. Vier Anzeigenblöcke anlegen: links, rechts, über den Spielen, in den News. Die Slot-ID ist die Zahl im Code, zum Beispiel `1234567890`.
4. In `ads.json` eintragen: `client` ist `ca-pub-` plus die Publisher-ID. `slots.left`, `slots.right`, `slots.board` und `slots.feed` sind die vier Zahlen.
5. In [ads.txt](../ads.txt) die Kommentarzeile aktivieren und `pub-0000000000000000` durch die Publisher-ID ohne `ca-` ersetzen.
6. Speichern und nach `main` schieben. Danach die Startseite hart neu laden.

Ein leeres Feld schaltet nur diesen einen Platz auf die eigene Anzeige zurück. `null` bei `left` oder `right` schaltet den Platz ganz aus, auch die eigene Anzeige.

## Sponsor statt AdSense

1. Motiv nach `ads/` legen, zum Beispiel `partner.webp`. Für die Seitenplätze passen 300 × 600 Pixel.
2. In `ads.json` bei `left` oder `right` den Namen, die HTTPS-Zielseite, den Text und `/ads/partner.webp` eintragen.
3. Solange für denselben Platz eine AdSense-Slot-ID steht, gewinnt AdSense. Die Sponsoranzeige kommt erst, wenn die Slot-ID leer ist.
