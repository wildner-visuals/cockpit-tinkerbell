# Design-Brief Boho (Partner-Cockpit)

## 1. Stil in Werten

**Hintergründe**
- Seite: `#F2E6D8` (warmes Creme)
- Karte: `#FBF5EC`
- Vertiefung/Zeile: `#E8D3B1`

**Holz-Töne**
- Hell (Birke): `#E8D3B1`
- Mittel (Eiche): `#B18A56`
- Dunkel (Nussbaum): `#4B2B18`
- Text: `#2F2A25` (dunkles Braun-Schwarz)

**Akzent Bernstein**
- Primär: `#D9A528`
- Aktiv/Hover: `#D96C06`
- Terrakotta (sparsam, Warnung/Sekundär): `#C16542`

**Schrift**
- Überschrift: `"Fraunces", "Georgia", serif`
- Fließtext: `"Inter", "Helvetica Neue", Arial, sans-serif`

**Ecken**: Radius `12px` (Karten), `999px` (Chips/Buttons)

**Schatten**: weich und warm, z. B. `0 2px 8px rgba(75, 43, 24, 0.12)`

**Muster/Motive** (sparsam einsetzen)
- Linien: feine Trennlinien in `#B18A56` mit 30 % Deckkraft
- Pflanzen-Motiv als kleines Icon, Makramee-Anmutung nur als Rand-Ornament
- Rattan/Korb-Anmutung über Rundungen und Geflecht-Linien, keine Bilder

Begründung: Erdtöne (Terrakotta, Ocker, Sand, Beige, Braun) bilden laut den Stil-Ratgebern die Basis, Holz, Rattan und Bambus sind typisch, kräftige Akzente bleiben sparsam. Die Hex-Werte für Holz und Bernstein stammen aus Palette-Seiten und sind Vorschläge, nicht geprüfte Standards.

## 2. Holzoptik in reinem CSS

Kein Bild, nur Verläufe. Basis plus zwei Maserungs-Lagen mit leicht unterschiedlichen Winkeln und Abständen:

```css
.holz {
  background-color: #B18A56;
  background-image:
    repeating-linear-gradient(92deg, rgba(75,43,24,0.10) 0 1px, transparent 1px 7px),
    repeating-linear-gradient(88deg, rgba(232,211,177,0.18) 0 2px, transparent 2px 19px),
    linear-gradient(180deg, #C9A06A, #A87A4A);
  border-radius: 12px;
  box-shadow: 0 2px 8px rgba(75,43,24,0.12);
}
```

Die Winkel 88deg und 92deg verhindern ein zu starres Raster. Abstände ungleich lassen (7px, 19px) wirken natürlicher.

## 3. Referenzen (nur Links, keine Bilder übernommen)

1. https://www.moebel.de/magazin/einrichtungsstile/boho-stil-bunte-farben-und-entspannte-vibes: Boho-Wohnstil mit warmen Farben und entspannter Stimmung (nach Suchtreffer-Titel, Inhalt nicht im Detail gelesen).
2. https://www.obi.at/magazin/wohnen/innengestaltung/raumgestaltung/stil-boho-natur: Naturnaher Boho-Look mit Holz, Rattan und Beige als Basis.
3. https://www.hoeffner.de/wohnstile/boho: Möbelübersicht im Boho-Stil mit Holz und Naturmaterialien.
4. https://www.sanier.de/wohnen/einrichten/wie-funktioniert-der-boho-style-in-haus-und-wohnung: Erklärung, wie Boho in Wohnung und Haus funktioniert.
5. https://www.benjaminmoore.com/en-us/paint-colors/boho: Farbpalette mit Erdtönen für den Boho-Stil.
6. https://www.wayfair.com/sca/ideas-and-advice/styles/boho-color-palettes-for-a-free-spirited-space-T24173: Boho-Farbpaletten mit Holz- und Terrakotta-Tönen.
7. https://developer.mozilla.org/en-US/docs/Web/CSS/repeating-linear-gradient(): Referenz zu `repeating-linear-gradient` für die Maserung.
8. https://codepen.io/bitmap/pen/AzowBq: Beispiel für gestreifte Holzanmutung per Verlauf.

## Recherche-Qualität

Dünn bei den konkreten Hex-Werten: Sie kommen aus generischen Palette-Seiten, nicht aus einer Designquelle. Der Stil selbst ist durch mehrere Ratgeber gut belegt. Die Quellen 1 bis 4 wurden nur über Suchtreffer-Ausschnitte bewertet, nicht vollständig geöffnet.
