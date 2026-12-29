# Khatt, ein Atelier für arabische Kalligrafie

**https://grassdafmdq.github.io/khatt/** – auf dem Handy öffnen und „App installieren“ (Android) oder „Zum Home-Bildschirm“ (iPhone).

Gestaltet arabische Kalligrafien aus Ebenen: Text, Rahmen, Ornamente, Bilder und Federstriche. Startet mit fertigen Vorlagen, zeigt das Blatt an Wand, T-Shirt oder Tasse und speichert als PNG, SVG und Video. Läuft nach dem ersten Laden auch ohne Internet.

## Aufbau
- `js/text.js` Schriften, Umrisse mit HarfBuzz, Dehnung · `js/kufi.js` Quadrat-Kufi · `js/shapes.js` Formen · `js/layout.js` Anordnung, darunter Istif
- `js/ornaments.js` Rahmen, Motive, Zeichen, Muster · `js/paint.js` Farben und Federstriche · `js/doc.js` Ebenen, Effekte, Canvas und SVG · `js/templates.js` Vorlagen · `js/mock.js` Vorschau am Objekt (gezeichnete Szenen) · `js/film.js` Video · `js/app.js` Oberfläche
- Neue Dateien in `js/` auch in `sw.js` eintragen und dort `V` erhöhen.

## Lizenzen
Schriften: `fonts/LIZENZEN.md`. HarfBuzz: `vendor/LICENSE-harfbuzzjs`.
Icon: das Wort خط in den unveränderten Buchstaben von Aref Ruqaa (arabischer Teil von Abdullah Aref, OFL), nur eingefärbt. Kein KI-Bild.
