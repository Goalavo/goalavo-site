# Seitenwerbung auf Goalavo.com

1. Lade das Motiv in diesen Ordner, zum Beispiel als `partner.webp`. Für die Hochformatplätze passt ein Motiv mit 300 × 600 Pixeln.
2. Öffne [ads.json](../ads.json) und bearbeite `left` oder `right`. Setze `headline` auf den Namen des Partners, `url` auf seine HTTPS-Zielseite und `image` auf `/ads/partner.webp`. `description` und `action` enthalten den kurzen Anzeigentext und die Linkbeschriftung.
3. Speichere die Änderungen in `main`. GitHub Pages veröffentlicht die neue Anzeige zusammen mit der Website.

Mit `null` für `left` oder `right` schaltest du den jeweiligen Platz aus. Zielseiten auf Goalavo werden als Eigenwerbung gekennzeichnet. Externe Zielseiten werden als Werbung gekennzeichnet. Die Anzeige erscheint für Gäste und Free-Konten, wenn am Seitenrand genügend Platz für das Format vorhanden ist.
