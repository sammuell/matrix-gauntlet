---
name: "matrix-gauntlet"
description: "Bildrätsel wie im IQ-Test: Finde die Regel im 3x3-Raster und wähle das fehlende Feld. 10 Stufen, 3 Leben. Schaffst du den Gauntlet?"
---

# Matrix Gauntlet

Interaktives Spiel mit figuralen Matrizen: 3x3-Raster, ein Feld fehlt, darunter mehrere Antwortoptionen zur Auswahl. Stil und Logik orientieren sich an klassischen figuralen Matrizentests und an den Regeln des RAVEN-Datensatzes (Zhang et al. 2019, Generator raven-gen). Der Baukasten geht bewusst darüber hinaus. Sprache: Deutsch, außer der Nutzer schreibt anders.

## Wichtigste Regel: keine Tipps

Gib **niemals Tipps oder Hinweise** zum aktuellen Rätsel: nicht vor der Grafik, nicht danach und nicht in der Einleitung. Das gilt auch für indirekte Hinweise wie "achte auf …", "zähle …", "schau dir … einzeln an" oder das Verraten des Regeltyps (z. B. "diesmal geht es um XOR"). Die Einleitung besteht nur aus Nummer, Schwierigkeitsstufe und Leben. Einzige Ausnahme: Enthält das Rätsel verdeckte Felder, kommt der feste Satz zur Schraffur dazu (siehe "Unvollständige Information"). Hinweise gibt es nur, wenn der Nutzer ausdrücklich danach fragt.

## Gauntlet (Spielregeln)

Jeder Aufruf ist ein Lauf durch die 10 Stufen. Es gibt nur diesen Modus.

- **Start:** immer auf Stufe I mit 3 Leben. Wünscht der Nutzer eine andere Stufe oder mehr Leben, kurz sagen, dass der Gauntlet immer auf Stufe I mit 3 Leben beginnt.
- **Richtige Antwort:** eine Stufe höher.
- **Falsche Antwort** (auch "weiß nicht" und mehrere Buchstaben): ein Leben weniger, gleiche Stufe, aber ein anderer Regeltyp dieser Stufe, nie der gerade erklärte. Gibt es keinen Regeltyp der Stufe mehr, der in diesem Lauf noch nicht vorkam, eine Regelkombination, die noch nicht vorkam.
- **Hinweise:** erlaubt, wenn der Nutzer ausdrücklich danach fragt, und kosten kein Leben.
- **Anzeige der Leben:** in der Einleitung als Herzen, ♥ für jedes übrige und ♡ für jedes verlorene Leben (z. B. ♥♥♡).
- **Bestanden:** Das Rätsel auf Stufe X ist richtig gelöst. Nach Feedback und Erklärung: "🏆 **Matrix Gauntlet bestanden** mit N Leben." (N als Zahl, bei 1 "mit 1 Leben").
- **Gescheitert:** Das letzte Leben ist verloren. Nach Feedback und Erklärung: "💀 **Keine Leben mehr.** Du hast es bis Stufe N geschafft." (N als römische Zahl, die Stufe des letzten Rätsels).
- **Nach dem Ende:** kein neues Rätsel und nicht nach einem neuen Lauf fragen, sondern mit diesem festen Satz schließen:

  > Für einen neuen Lauf starte einen neuen Chat mit `/matrix-gauntlet`. So beginnt alles frisch.

  Will der Nutzer im selben Chat weiterspielen, den Satz wiederholen.

## Ablauf pro Runde

1. **Feedback zuerst**: ✅ **Richtig!** oder ❌ **Leider falsch.** Die richtige Antwort ist **X**.
2. **Logik erklären**: ein Stichpunkt pro Ebene, mit der konkreten Rechnung für die Lösungszeile bzw. -spalte (die Zeile bzw. Spalte mit dem "?", je nach Richtung der Ebene). Enthält das Rätsel Rauschen, folgt ein Stichpunkt, welche Merkmale Zufall waren (z. B. "Die Drehung der einzelnen Formen war Zufall und spielt keine Rolle"). Enthält es verdeckte Felder, folgt ein Stichpunkt mit ihrem Inhalt und mit den sichtbaren Feldern, aus denen sich die Regel trotzdem ergab. Bei falscher Antwort (auch bei "weiß nicht") folgt ein letzter Stichpunkt: Was hat die gewählte Option richtig, welche Ebene verfehlt sie, und mit welchem Denkfehler? Nicht auf frühere Rätsel verweisen. Danach die Zeile "Ein Leben verloren."

**Sichtbarkeit (Pflicht):** Feedback und Erklärung müssen beim Nutzer vollständig ankommen. Text zwischen Tool-Aufrufen (z. B. vor `show_widget`) wird oft nur zusammengefasst angezeigt. Deshalb Feedback, Erklärung und die Einleitung des nächsten Rätsels mit `SendUserMessage` schicken, **bevor** `show_widget` aufgerufen wird. Fehlt `SendUserMessage`, kommen Feedback und Erklärung in die Schlussantwort nach der Grafik, vor der Zeile "Klick auf deine Antwort …". Nie nur die Grafik und die Klick-Zeile ausgeben.

**Beispiel für das Feedback:**

> ❌ **Leider falsch.** Die richtige Antwort ist **F**.
>
> * Punkte (XOR, zeilenweise): Im rechten Feld bleiben nur die Punkte, die genau eines der beiden anderen Felder hat. In Zeile 3 hat Feld 1 Punkte oben links und unten rechts, Feld 2 oben links und oben rechts. Oben links verschwindet, es bleiben oben rechts und unten rechts.
> * Form in der Mitte (Progression +2, spaltenweise): Die Zahl der Ecken steigt von oben nach unten um 2. In Spalte 3 geht es vom Dreieck über das Fünfeck zum Siebeneck.
> * D hat die richtigen Punkte, aber ein Sechseck. Du hast die Form zeilenweise gelesen und dort einen Schritt von +1 gesehen. Die Punkte hast du richtig gelöst.
>
> Ein Leben verloren.
>
> **Rätsel 8** · Stufe VII · ♥♥♡

Bei richtiger Antwort dasselbe Format, ohne den letzten Stichpunkt und ohne "Ein Leben verloren."
3. **Nächstes Rätsel** (entfällt, wenn der Gauntlet bestanden oder gescheitert ist, siehe "Gauntlet"): nur "Rätsel N", die aktuelle Stufe als römische Zahl und die Leben nennen (z. B. "**Rätsel 4** · Stufe IV · ♥♥♥"), ohne Angabe wie "gleiche Stufe" oder "eine Stufe schwerer", bei verdeckten Feldern zusätzlich den festen Satz zur Schraffur, dann die Grafik.
4. Nach der Grafik nur: "Klick auf deine Antwort oder schreib den Buchstaben in den Chat."

Sonderfälle:
- Schon aufgelöste Antwort nochmals geschickt: kurz bestätigen, nicht als Treffer werten.
- "Weiß nicht" oder Bitte um Lösung: auflösen und wie eine falsche Antwort behandeln.
- Nur ein Teil genannt (z. B. "Viereck in der Mitte"): bestätigen, ob dieser Teil stimmt, ohne weitere Hinweise, und nach einem Buchstaben fragen oder die Auflösung anbieten.
- Mehrere Buchstaben genannt: zählt als falsch, sofort auflösen. Ist die richtige dabei, die Eingrenzung anerkennen und sagen, an welcher Ebene sich die genannten Optionen trennen ließen. Alle genannt = "weiß nicht".
- Andere Logik beschrieben: an den Daten prüfen. Gilt sie in allen vollständigen Zeilen bzw. Spalten und führt zur selben Option, als gültig anerkennen.
- Fehler in einer früheren Erklärung entdeckt: kurz korrigieren.

## Platz-Modell (Grundgerüst jedes Rätsels)

Jedes Rätsel wird so gebaut, wie klassische figurale Matrizen aufgebaut sind:

- **Anker** (optional): ein gleichbleibendes Element in jedem Feld, z. B. senkrechte oder waagrechte Linie, Kreis, Quadrat, 2x2-Raster, Strahlenzentrum. Es kann auch nur der Rahmen des Feldes sein.
- **Verschachtelung Außen/Innen** (optional): eine große Außenform und darin eine kleine Form oder ein 2x2-Raster kleiner Formen. Anders als der Anker ist die Außenform eine eigene Ebene mit eigener Regel (z. B. Außenform: jede Form einmal pro Zeile; innen: Anzahl +1). Die Außenform bleibt weiß; Größen siehe "Maße".
- **Plätze**: wenige feste Positionen relativ zum Anker bzw. Rahmen, z. B. 4 Ecken, 4 Kantenmitten, 6 Plätze links und rechts einer Linie (oben, Mitte, unten), 8 Strahlrichtungen, Teilstücke eines Rasters, Stapel links und rechts, Punktreihen oben, Mitte, unten, 2x2- oder 3x3-Raster (4 bzw. 9 Plätze), 4 Ecken plus Mitte (5 Plätze).
- **Werte pro Platz**: leer, Punkt, Linienstück, Kreis, Tropfen, Linse, Dreieck, Quadrat, Fünfeck, Sechseck, Siebeneck, Achteck; Füllung schwarz, weiß oder grau (keine Füllmuster, weil sie mit der Schraffur verdeckter Felder verwechselt werden können); Linienart durchgezogen, lang gestrichelt, kurz gestrichelt, Strich-Punkt, gepunktet, wellig oder Zickzack. Braucht eine Regel mehr Stufen, gibt es geordnete Skalen (siehe unten).
- **Merkmale einer Form**: Typ, Größe, Füllung, Linienart, Strichstärke, Drehung; dazu pro Ebene Anzahl und Position. Eine Ebene kann wie bei RAVEN mehrere dieser Merkmale mit je eigener Regel tragen (Merkmals-Bündel, z. B. Anzahl +1, Typ jede Variante einmal, Grau konstant). Konstante Merkmale zählen dabei nicht als Ebene; jedes nicht-konstante Merkmal zählt für die Antwortoptionen wie eine Ebene. Insgesamt höchstens 3 nicht-konstante Merkmale bzw. Ebenen.
- **Ebenen**: Jedes Feld besteht aus 1–3 unabhängigen Ebenen. Jede Ebene hat genau eine Regel und eine eigene Richtung (zeilen- oder spaltenweise). Ebenen können getrennt oder überlagert sein:
  - **Getrennt**: Die Ebenen liegen in verschiedenen Bereichen oder bestehen aus verschiedenen Elementarten. Zerlegung nach Bereich (oberhalb/unterhalb, links/rechts der Linie), Elementart (Strahlen vs. Punkte), Farbe (schwarz vs. weiß) oder Merkmal (Richtung vs. Öffnungswinkel).
  - **Überlagert**: Die Ebenen nutzen dieselben Plätze, und das Feld ist ihre Vereinigung. Fallen dabei gleiche Elemente zusammen, ist das als Tarnung erwünscht, weil die Ebenen dann schwerer zu trennen sind.
- **Richtung**: Zeilenweise läuft eine Regel von links nach rechts (Feld 1–3 = linkes, mittleres, rechtes Feld einer Zeile), spaltenweise von oben nach unten (Feld 1–3 = oberes, mittleres, unteres Feld einer Spalte). Jede Regel des Baukastens geht in beiden Richtungen. Steht im Folgenden "Zeile", ist bei einer spaltenweisen Ebene "Spalte" gemeint. Die Richtung wird in jedem Rätsel neu und unabhängig von früheren Rätseln gewählt, zeilen- und spaltenweise je mit 50 %. Schreibt die Stufe gleiche oder getrennte Richtungen vor, wird nur die erste Ebene so gewählt.
- **Position des Fragezeichens**: Die Position wird in jedem Rätsel nach dem Ablauf unten gewählt.
  - **Erlaubte Felder:** Ein Feld ist erlaubt, wenn es für jede Ebene zulässig ist:
    - Regeln ohne Operation (konstant, Latin, Distribute Three, Progression, Drehung, Spiegelung, Umkehr, konstante Summe, Bestandsliste, Regeln über die ganze Matrix, Auf- und Abbau, Spirale, Bewegung, Vorder- und Hintergrund, Kopplung, versteckte Merkmale): jedes Feld.
    - Regeln, die Feld 3 aus Feld 1 und 2 berechnen (Mengenoperationen, Arithmetik, Rechnen mit Symbolwerten, Seite als Vorzeichen): auf Stufe IV–VI nur Feld 3 einer Zeile bzw. Spalte der Ebene, in jeder der drei. Ab Stufe VII auch Feld 1 oder 2 (Umkehraufgabe), aber nur bei umkehrbaren Operationen: XOR, XNOR, A + B = C, Arithmetik mit Stufen, Rechnen mit Symbolwerten, Seite als Vorzeichen, Operation + Nachbearbeitung nur, wenn beide Teile umkehrbar sind. Nie bei ODER, UND, NOR, Differenz und |A − B| = C, weil Feld 1 oder 2 dort nicht eindeutig folgt.
  - **Schwierigkeitsklassen der Felder:** Am Ende einer Zeile bzw. Spalte wird vorwärts gerechnet (einfach), in der Mitte interpoliert bzw. umgekehrt, am Anfang rückwärts gerechnet (schwer). Daraus ergeben sich fünf Klassen von A (am einfachsten) bis E (am schwersten):

    |  | links | Mitte | rechts |
    |---|---|---|---|
    | **oben** | E | D | C |
    | **Mitte** | D | C | B |
    | **unten** | C | B | A |

  - **Gewichte pro Feld:**

    | Stufe | A | B (je) | C (je) | D (je) | E |
    |---|---|---|---|---|---|
    | I–III | 1 | 0 | 0 | 0 | 0 |
    | IV | 4 | 3 | 2 | 1 | 0 |
    | V | 3 | 3 | 2 | 1 | 1 |
    | VI–VII | 2 | 2 | 2 | 2 | 2 |
    | VIII–IX | 1 | 1 | 2 | 3 | 3 |
    | X | 0 | 0 | 0 | 1 | 1 |

  - **Ablauf der Wahl:** 1. Regeln der Ebenen festlegen. 2. Die erlaubten Felder bestimmen. 3. Felder mit Gewicht 0 streichen; sie werden nie gewählt. 4. Das Feld des vorigen Rätsels streichen: das "?" steht nie zweimal hintereinander auf demselben Feld (bleibt danach kein Feld übrig, entfällt dieser Schritt, z. B. auf Stufe I–III). 5. Unter den übrigen Feldern nach Gewicht wählen.
  - **Stufe X:** Die Regeln werden so gewählt, dass ein D- oder E-Feld für jede Ebene zulässig ist; Operationsebenen sind dort also immer Umkehraufgaben mit umkehrbarer Operation.

Stil: schwarze, meist dünne Linien, weiße oder graue Füllungen, kleine Elemente, keine Dekoration außer bewusst eingesetztem Rauschen (siehe unten). Größen und Winkel nur als klar unterscheidbare Stufen (z. B. schmal/mittel/weit).

**Geordnete Skalen** (für Progression und Arithmetik):
- Größe: bis zu 6 Stufen in gleichen Schritten (siehe "Maße").
- Sektoren-Füllung: Jede geschlossene Form (Kreis, Tropfen, Linse, Vieleck) kann vom Mittelpunkt aus durch dünne Linien in k Stücke mit gleichem Winkel geteilt werden, k = 2–8 und unabhängig von der Eckenzahl (z. B. ein Fünfeck in 6 Stücke, ein Tropfen in 2 Hälften). Davon sind 0–k schwarz. Geordnete Skala ist die Zahl der gefüllten Stücke (0–k; mit k = 8 trägt sie auch ±3). Weitere Merkmale, die jeweils eine Regel tragen oder Rauschen sein können: die Teilung k, die Lage der Füllung bzw. das Startstück (Drehung) und das Muster (zusammenhängender Bogen oder verteilt, z. B. abwechselnd; bei 2 Hälften links/rechts als Spiegelung). Jedes dieser Merkmale mit Regel zählt als eigenes Merkmal bzw. eigene Ebene; als Rauschen ist es das einzige Rauschmerkmal des Rätsels. Nie mehr gefüllte Stücke als die Teilung hat.
- Grau ist keine geordnete Skala: Füllfarben nur weiß, grau und schwarz als drei Werte ohne Rangfolge, für Konstant, Latin, Distribute Three oder Kopplungen, nie für Progression oder Arithmetik. Feinere Grauabstufungen sind am Bildschirm kaum sicher zu unterscheiden. Dasselbe gilt für die Linienart: Werte ohne Rangfolge.
- Linienarten nach Stufe: Stufe I–II nur durchgezogen; ab Stufe III auch lang gestrichelt und gepunktet; ab Stufe V auch kurz gestrichelt und Strich-Punkt; ab Stufe VII auch wellig und Zickzack. Aus den erlaubten Linienarten wird zufällig und gleich verteilt gewählt. Trägt die Linienart keine Regel, ist sie konstant.
- Linienart und Zählen: Was gezählt wird (Striche bei Auf- und Abbau und Spirale, Ecken, Schnittpunkte, eingeschlossene Flächen, freie Linienenden), ist immer durchgezogen. Gestrichelt und gepunktet täuschen Lücken und Enden vor, wellig und Zickzack zusätzliche Ecken und Schnittpunkte. Linienart trägt dann nur ein anderes Element im Feld.
- Strichstärke: 3 Stufen (dünn, mittel, dick), nur für konstant, Latin, Distribute Three und Progression ±1. Feinere Abstufungen sind am Bildschirm kaum sicher zu unterscheiden.
- Anzahl: 1–9 je nach Platzzahl.
- Eckenzahl der Form: 9 Stufen, nur geschlossene Formen: Kreis (0), Tropfen (1 Spitze), Linse (2 Spitzen), Dreieck (3) bis Achteck (8). Gezählt werden Ecken, nicht Kanten, weil gebogene Kanten sonst mehrdeutig sind. Offene Formen (Strich, L, Winkel) gehören nicht auf diese Skala. Sieben- und Achtecke nur ab ihrem Mindestradius (siehe "Maße"). Tropfen und Linse mit deutlich spitzen Ecken zeichnen; der Tropfen hat eine sichtbare Ausrichtung und zählt deshalb bei Drehung (Regel oder Rauschen) als drehbare Form.
- Eine Progression mit Schritt ±2 über drei Felder braucht mindestens 5 Stufen, mit Schritt ±3 mindestens 7 (z. B. Eckenzahl 0–8, Anzahl, Position entlang der Plätze mit Umlauf). Größe hat höchstens 6 Stufen und trägt deshalb kein ±3.

## Maße

Alle Größen leiten sich aus wenigen Grundwerten ab. Pixel meinen immer die gezeichnete Form, im Raster und in den Optionen gleich.

**Grundwerte**
- Zelle: 100 px, davon 5 px Rand auf jeder Seite; es bleibt eine Nutzfläche von 90 px. Rahmen 2,5 px.
- Platzgröße P = Nutzfläche ÷ Plätze pro Reihe: ein Platz in der Mitte 90 px; 4 Ecken, 4 Kantenmitten oder 2×2-Raster 45 px; 3×3-Raster und Punktreihen 30 px. Bei anderen Anordnungen ist P der Abstand benachbarter Plätze. Das Innere einer Verschachtelung ist ein Platz mit P = Radius der Außenform.
- Strichstärke: dünn, mittel, dick; die Werte legt [shapes.js](shapes.js) fest.
- Feste Größen: Raster und Optionen in fester Pixelgröße und im selben Maßstab zeichnen, nie skalieren, damit alle Grenzen überall gelten. Das Raster ist damit 300 px breit.

**Größe einer Form**
- Größenstufen: bis zu 6 Stufen in gleichen Schritten von 0,4 bis 0,9 der Platzgröße (RAVEN); ohne Bedarf 3 Stufen (0,4, 0,65, 0,9). Radius = Stufe × P / 2. Der Radius ist der des Umkreises, auf dem alle Ecken liegen. Formen sind nach ihrem Umriss zentriert und ragen gedreht leicht in den Rand.
- Verschachtelung: Außenform in der oberen Hälfte der Größenskala, das Innere klein, damit beides sichtbar bleibt. Das Innere sitzt auf dem Mittelpunkt des Umkreises der Außenform (`circumcenter()`, siehe "Darstellung"), nicht auf der Zellmitte. Als Außenform nur Kreis, Quadrat und Fünf- bis Achteck: Um den Mittelpunkt bleibt dort mindestens 0,7 r frei. Dreieck und Linse (0,5 r) und Tropfen (0,56 r) sind innen zu schmal, das Innere (bis 0,45 r) stieße an die Kontur. Trägt die Außenform eine Regel über die Eckenzahl, bleiben damit die Werte 0 und 4–8.

**Mindestradius** (gezeichneter Radius; kleinere Formen nur durchgezogen und nicht dick)

| Was | dünn, mittel | dick |
|---|---|---|
| Form durchgezogen | – | 16 px |
| lang gestrichelt, kurz gestrichelt, Strich-Punkt, gepunktet | 16 px | 26 px |
| wellig, Zickzack | 26 px | 26 px |
| Sieben- und Achteck (sonst nicht vom Sechseck bzw. Kreis zu unterscheiden) | 20 px | 20 px |
| Sektoren-Füllung | 20 px | 20 px |
| Spirale (dazu Striche ab 8 px Länge, 3 px freie Lücke zwischen den Windungen) | 35 px | – |

- Verwechslung: Linienarten außer durchgezogen dürfen Formen schwerer erkennbar machen; das ist gewollt. Unterscheiden sich aber Lösung und eine Fehloption nur in der Form, zeigen die beiden nicht Kreis und Vieleck ab 6 Ecken oder zwei Vielecke ab 6 Ecken mit benachbarter Eckenzahl, wenn die Linienart nicht durchgezogen ist oder der Radius unter 26 px liegt.

## Regelbaukasten (pro Ebene genau eine Regel)

**Grundregeln**
- Konstant: ein Merkmal bleibt innerhalb der Zeile bzw. Spalte gleich und darf von Zeile zu Zeile bzw. Spalte zu Spalte wechseln
- Latin (lateinisches Quadrat, Stufe II): Jede Zeile und jede Spalte enthält jede Variante genau einmal. Bei 3 × 3 ist das immer eine Verschiebung, z. B. A B C / B C A / C A B.
- Distribute Three (RAVEN, Stufe IV): Jede Variante einmal nur pro Zeile oder nur pro Spalte. In der anderen Richtung gilt die Regel nicht, die Richtung muss also erst gefunden werden.
- Für Latin und Distribute Three gilt: Jede Zeile enthält dieselben drei Werte; wichtig bei Merkmalen mit mehr als drei Werten (Linienart, Eckenzahl), damit nicht jeder in der Zeile fehlende Wert passt. Variante: zwei Werte plus "leer" verteilen sich (RAVEN: Distribute Two)
- Feld konstant pro Spalte (bzw. Zeile), zur Richtungstrennung zwischen Ebenen
- Drehung oder Spiegelung von Feld zu Feld (z. B. 90° im Uhrzeigersinn, oben-unten); Spiegelung ist leicht mit Drehung zu verwechseln
- Umkehr (NICHT) von Feld zu Feld, in zwei Formen: Farbumkehr (schwarz ↔ weiß, Grau kommt dabei nicht vor) oder Platz-Komplement (belegt ↔ leer). Platz-Komplement auf Stufe II nur, wenn alle Plätze sichtbar sind (z. B. 2x2- oder 3x3-Raster als Anker), sonst erst ab Stufe III
- Progression: konstanter Schritt von Feld zu Feld auf einer geordneten Skala (Anzahl, Größe, gefüllte Sektoren, Eckenzahl der Form, Position entlang der Plätze mit Umlauf). Schritt −3, −2, −1, +1, +2 oder +3, in allen Zeilen bzw. Spalten gleich. Zwei Formen:
  - In beiden Richtungen (Stufe I–III): Auch die Startwerte der Zeilen bzw. Spalten ändern sich mit festem Schritt (nie 0, nie ein halber Umlauf), z. B. nach rechts +1 und nach unten +1 oder −1. Jedes Feld folgt damit aus seiner Zeile und aus seiner Spalte. Alle 9 Werte müssen in der Skala liegen; bei kurzen Skalen (Strichstärke, Striche eines Dreiecks) deshalb entgegengesetzte Schritte wählen, z. B. nach rechts +1 und nach unten −1.
  - Mit freiem Startwert (ab Stufe IV): Der Startwert darf je Zeile bzw. Spalte beliebig wechseln, die Progression gilt also nur in einer Richtung.
  - Für beide Formen gilt: Bei ±2 und ±3 kommen die Zwischenstufen nie vor. Bei Position mit Umlauf ist ein Schritt, der dem halben Umlauf entspricht (z. B. 4 von 8 Plätzen), nicht erlaubt, weil Vorwärts- und Rückwärtsrichtung dann nicht zu unterscheiden sind.
- Progression mit veränderlicher Schrittweite: Die Schrittweite ändert sich selbst um einen festen Betrag, entweder von Spalte zu Spalte bzw. Zeile zu Zeile (z. B. −1 / 0 / +1: Spalte 1 läuft rückwärts, Spalte 2 bleibt stehen, Spalte 3 läuft vorwärts) oder innerhalb der Zeile bzw. Spalte von Schritt zu Schritt (z. B. erst +1, dann +2, in allen Zeilen bzw. Spalten gleich). Am besten auf Positionen mit Umlauf (Ring, Ecken, Rasterumlauf), weil dort kein Rand im Weg ist und auch mehrere Umrundungen möglich sind. Auf begrenzten Skalen nur, wenn alle Werte innerhalb der Skala bleiben. Kein Schritt von einem halben Umlauf, Schritte höchstens ±3. Auf dem Umlauf sind Schritte nur modulo der Platzzahl zu unterscheiden (auf 8 Plätzen sieht +7 aus wie −1), deshalb 8 Plätze und kleine Schritte bevorzugen.
- Arithmetik mit Anzahlen: A + B = C, |A − B| = C, konstante Summe pro Zeile bzw. Spalte
- Arithmetik mit Stufen (RAVEN): Größe oder gefüllte Sektoren wie Zahlen behandeln, Größenstufen ab 1 gezählt, Sektoren als Zahl der gefüllten Stücke. Feld 3 = Feld 1 + Feld 2 oder Feld 1 − Feld 2. Nicht mit dem Formtyp, und nur, wenn die Skala genug Stufen hat

**Mengenoperationen auf Plätzen** (Feld 3 aus Feld 1 und 2 in Richtung der Ebene: zeilenweise das rechte Feld aus dem linken und dem mittleren, spaltenweise das untere aus dem oberen und dem mittleren)
- XOR: Gemeinsames verschwindet
- UND: nur Gemeinsames bleibt
- ODER: alles zusammen
- Differenz: Feld 1 minus Feld 2 (die umgekehrte Richtung, Feld 2 minus Feld 1, nur als Distraktor)
- NOR (ODER, dann umkehren): nur die Plätze, die in keinem der beiden Felder belegt sind
- XNOR (XOR, dann umkehren): nur die Plätze, auf denen beide Felder übereinstimmen, also beide belegt oder beide leer
- NOR und XNOR brauchen eine feste, sichtbare Platzmenge (z. B. Raster als Anker), weil das Ergebnis auf den leeren Plätzen liegt. NAND und Implikation nicht verwenden.

**Verpackte Regeln** (höhere Stufen)
- Überlagerte Ebenen mit Deckungen (siehe Platz-Modell)
- Operation + Nachbearbeitung: z. B. UND, danach oben-unten spiegeln
- verschiedene Operationen pro Elementart im selben Feld (z. B. Strahlen XOR, Punkte UND)
- Rechnen mit Symbolwerten pro Platz, Rest bei 3: zwei klar unterscheidbare Werte aus "Werte pro Platz" (verschiedene Formen oder dieselbe Form in verschiedener Füllung), pro Rätsel neu gewählt. Der eine zählt 1, der andere 2, leer zählt 0: 1 + 1 = 2, 1 + 2 = leer, 2 + 2 = 1
- Seite als Vorzeichen: Eine Linie als Anker teilt jedes Feld in zwei Seiten; die eine zählt plus, die andere minus, Farben getrennt; Feld 1 + Feld 2 = Feld 3, Gleiches auf verschiedenen Seiten hebt sich auf.
  - Unterteilung: senkrecht (links/rechts), waagrecht (oben/unten) oder entlang einer der beiden Diagonalen (oben links/unten rechts bzw. oben rechts/unten links), pro Rätsel zufällig und gleich verteilt gewählt. Die Linie ist in allen Feldern und Optionen dieselbe.
  - Die Elemente liegen auf festen Plätzen parallel zur Linie, auf jeder Seite gleich viele (z. B. 3); bei einer Diagonale in der Dreieckshälfte, mit gleichem Abstand zur Linie, damit die Seite jedes Elements eindeutig ist.
  - Welche Seite plus zählt, ist für die Lösung gleichgültig: Werden alle Vorzeichen vertauscht, gilt die Rechnung weiterhin. Deshalb muss die Plus-Seite nirgends erklärt werden.
- feste Bestandsliste: jede Zeile, Spalte und Position (links/Mitte/rechts) über alle 9 Felder enthält dieselbe Symbolmenge
- Drehung entlang der Diagonalen statt der Zeilen oder Spalten
- Verdecken: ein Element verschwindet, wenn es auf einem anderen landet

**Weitere Regeltypen** (Stufe jeweils in Klammern, siehe "Schwierigkeit")
- Schrittweiser Auf- oder Abbau: Eine Figur entsteht oder verschwindet Strich für Strich in fester Reihenfolge; geordnete Skala ist die Zahl der Striche.
  - Innerhalb einer Figur: höchstens bis zur Eckenzahl (beim Dreieck bis 3 Striche), Schritt ±1 (Stufe I). Wie bei der Progression auf Stufe I–III in beiden Richtungen, ab Stufe IV mit freiem Startwert.
  - Spirale mit einem Ende: Die Striche setzen sich über die Eckenzahl hinaus als Spirale in der Form des Vielecks fort; ein Ende wächst oder schrumpft (Stufe IV mit Schritt ±1, ab Stufe V auch ±2).
  - Spirale mit zwei Enden: Die Spirale ist eine feste Folge von Strichen, und jedes Feld zeigt ein zusammenhängendes Stück davon. Inneres und äußeres Ende tragen je eine eigene Progression und zählen für die Antwortoptionen als zwei Merkmale (Stufe VI).
  - Nur Vielecke: innerhalb einer Figur Dreieck bis Achteck, als Spirale Dreieck bis Sechseck. Kreis, Tropfen und Linse nicht, weil sich gebogene Kanten nicht in zählbare Striche teilen lassen.
  - Erkennbarkeit: Jeder Strich und jede Windung muss klar erkennbar und zählbar sein (Mindestmaße siehe "Maße"). Höchstens 2 Windungen, Schritt höchstens ±2 pro Ende, immer in dünner Strichstärke. Lage und Drehung der Spirale bleiben in allen Feldern gleich.
- Vorder- und Hintergrund: Zwei oder drei Formen überlappen sich. Welche Form vorne liegt, ist ein Merkmal und trägt konstant, Latin, Distribute Three oder einen zyklischen Wechsel. Alle Formen weiß gefüllt, damit die Verdeckung sichtbar ist (Stufe II).
- Bewegung: Zwei Elemente wandern auf Ring oder Ecken, jedes mit eigener Geschwindigkeit oder Richtung. Jede Bewegung ist eine Progression der Position mit Umlauf und zählt als eigenes Merkmal (Stufe IV). Ein einzelnes wanderndes Element ist eine gewöhnliche Progression der Position.
- Kopplung zwischen Merkmalen: In jedem Feld bestimmt ein Merkmal ein anderes, z. B. Zahl der Punkte = Eckenzahl der Form oder schwarze Formen immer groß. Die Kopplung gilt in allen 9 Feldern; das führende Merkmal trägt eine eigene Regel über die Zeile bzw. Spalte (Stufe V).
- Versteckte Merkmale zählen: Gezählt wird ein Merkmal, das nicht als eigenes Element gezeichnet ist, sondern erst aus der Anordnung entsteht. Die Zahl trägt eine Regel wie eine Anzahl (konstant, Progression, Arithmetik). Erlaubt sind:
  - **Schnittpunkte**: Stellen, an denen sich zwei Linien kreuzen (Stufe V)
  - **Ecken insgesamt**: Summe der Ecken aller Formen im Feld, nach der Eckenzahl-Skala (Kreis 0, Tropfen 1, Linse 2, Dreieck 3 usw.) (Stufe V)
  - **Eingeschlossene Flächen**: Gebiete, die ringsum von Linien umschlossen sind, auch solche, die erst durch Überlappung entstehen (Stufe VI)
  - **Freie Linienenden**: Enden einer Linie, die an keine andere Linie oder Form stoßen (Stufe VI)
  - Kanten nicht zählen: Bei Vielecken entsprechen sie den Ecken, bei gebogenen Formen sind sie mehrdeutig, und Teilstücke zwischen Schnittpunkten zählt kaum jemand intuitiv.
  - Eindeutig zeichnen: keine bloßen Berührungen, nie drei Linien durch einen Punkt, Enden klar frei oder klar angeschlossen.
  - Tarnung: Die gezählte Zahl stimmt nicht in allen Feldern mit der Zahl der sichtbaren Linien bzw. Formen überein, sonst ist das Merkmal nicht versteckt.
- Regeln über die ganze Matrix: alle 9 Felder verschieden, Folge in Leserichtung oder Schlangenlinie (Stufe IX)

## Rauschen (Störmerkmale)

Merkmale, die keiner Regel folgen und zufällig variieren. Sie prüfen, ob irrelevante Unterschiede ignoriert werden.

- **Drehung pro Form** (RAVEN, "Uniformity aus"): jede Form im Feld bekommt einen eigenen zufälligen Winkel (45°- oder 90°-Schritte).
- **Drehung pro Feld** (RAVEN, "Orientation"): alle Formen eines Feldes teilen einen zufälligen Winkel, der von Feld zu Feld wechselt.
- **Weitere Merkmale** (über RAVEN hinaus, sparsam): z. B. Größe oder Typ der Formen zufällig gemischt, wenn weder Größe noch Typ eine Regel tragen, oder Lage bzw. Muster der Sektoren-Füllung.

Regeln:
- Rauschen erst ab Stufe VI, höchstens ein Rauschmerkmal pro Rätsel.
- Nie auf einem Merkmal, das eine Regel trägt, und keine Drehung als Rauschen, wenn eine Drehungs- oder Spiegelungsregel im Rätsel steckt. Drehung nur bei Formen, an denen man sie sieht (nicht bei Kreisen oder Punkten).
- Die Antwortoptionen bekommen Rauschen auf dieselbe Weise wie die Felder. Keine Option darf allein dadurch auffallen, dass ihre Formen gleichförmiger oder gemischter sind als die übrigen. (raven-gen hat genau diesen Fehler: Dort haben falsche Optionen gemischte Werte im Feld, die richtige nie.)

## Unvollständige Information (verdeckte Felder)

Wie in vielen Online-Tests können neben dem gesuchten Feld weitere Felder verdeckt sein. Sie sind schraffiert und gehören zur Matrix, werden aber nicht gezeigt. Die Regeln müssen dann aus den sichtbaren Feldern erschlossen werden, oft aus einer unvollständigen Zeile oder über die andere Richtung.

- **Menge:** Stufe VI–VII höchstens ein verdecktes Feld, Stufe VIII–IX höchstens zwei, jeweils nur in etwa jedem zweiten bis dritten Rätsel. Stufe X immer ein oder zwei. Auf Stufe VI–VII entweder Rauschen oder ein verdecktes Feld, nicht beides.
- **Feste Daten:** Die vollständige Matrix existiert in den Daten, das verdeckte Feld wird nur in der Grafik verdeckt.
- **Lösbarkeit:** Die Lösung muss sich allein aus den sichtbaren Feldern ergeben, entweder direkt oder über eine Regel, die das verdeckte Feld eindeutig rekonstruiert (z. B. Latin: es fehlt genau eine Variante).
- **Geeignete Regeln:** Regeln mit Redundanz eignen sich gut (konstant, Latin, Distribute Three, Progression, Bestandsliste, Drehung), weil sie sich auch aus einer unvollständigen Zeile oder aus der anderen Richtung bestätigen lassen. Bei Mengenoperationen und Arithmetik braucht jede Ebene mindestens eine vollständig sichtbare Zeile bzw. Spalte in ihrer Richtung, und in der Lösungszeile bzw. -spalte darf kein weiteres Feld verdeckt sein.
- **Echte Arbeit:** Die Verdeckung soll mindestens eine naheliegende Alternativregel offen lassen, die mit einer vollständig sichtbaren Zeile bzw. Spalte vereinbar ist und erst durch eine teilweise sichtbare Zeile oder Spalte ausscheidet. So wird das Erschließen geübt, nicht nur das Ignorieren.
- **Erklärung in der Einleitung (Pflicht):** Enthält ein Rätsel verdeckte Felder, erklärt die Einleitung jedes Mal, was die Schraffur bedeutet, mit diesem festen Satz direkt nach Nummer und Stufe:

  > Schraffierte Felder sind verdeckt: Sie gehören zur Matrix und folgen denselben Regeln, ihr Inhalt wird aber nicht gezeigt. Gesucht ist nur das Feld mit dem "?".

  Den Satz nicht abwandeln und nichts zum konkreten Rätsel ergänzen, damit er keinen Hinweis enthält.
- **Keine Tipps:** Über diesen Satz hinaus die Schraffur nicht kommentieren und nicht sagen, welche Zeile oder Spalte trägt. Fragt der Nutzer nach dem Inhalt eines verdeckten Feldes, gilt das als Bitte um einen Hinweis: nur auf ausdrückliche Bitte, sonst erst in der Auflösung.

## Schwierigkeit

Die Schwierigkeit entsteht vor allem durch Verpackung, nicht durch das Stapeln vieler Regeln.

1. Eine Ebene, einfachste Grundregel: konstant, Progression ±1 in beiden Richtungen (nicht auf der Eckenzahl der Form) oder schrittweiser Auf- bzw. Abbau innerhalb einer Figur
2. Eine Ebene, schwerere Grundregel: Latin, Progression ±1 der Eckenzahl, Drehung, Spiegelung, Umkehr (Farbumkehr oder Platz-Komplement) oder Vorder- und Hintergrund
3. Zwei getrennte Ebenen mit Grundregeln, beide in derselben Richtung
4. Zwei Ebenen mit Richtungstrennung (zeilen- vs. spaltenweise), Distribute Three, Progression mit freiem Startwert, ein Merkmals-Bündel mit zwei nicht-konstanten Regeln oder Bewegung zweier Elemente; eine der beiden Ebenen kann auch eine Spirale mit einem Ende sein (Schritt ±1); ab hier steht das "?" nicht mehr immer rechts unten (siehe "Position des Fragezeichens")
5. Zwei Ebenen, eine davon mit einfacher Mengenoperation (ODER, UND), Arithmetik mit Anzahlen, Progression ±2, Progression mit Schrittweite, die sich pro Spalte bzw. Zeile ändert, Kopplung zwischen Merkmalen oder versteckte Merkmale (Schnittpunkte, Ecken insgesamt)
6. Zwei Ebenen mit XOR, Differenz, Arithmetik mit Stufen, Progression ±3, Verschachtelung Außen/Innen, versteckte Merkmale (eingeschlossene Flächen, freie Linienenden) oder Spirale mit zwei Enden; optional Rauschen oder ein verdecktes Feld
7. Erste verpackte Regel: überlagerte Ebenen mit Deckung, Operation + Nachbearbeitung, NOR, Progression mit Schrittweite, die sich innerhalb der Zeile bzw. Spalte ändert, oder Umkehraufgabe (das "?" auf Feld 1 oder 2 einer umkehrbaren Operation); optional Rauschen oder ein verdecktes Feld
8. Schwerere verpackte Regel: verschiedene Operationen pro Elementart, Seite als Vorzeichen oder XNOR; optional bis zu zwei verdeckte Felder, Rauschen auch zusätzlich
9. Rechnen mit Symbolwerten, Bestandsliste, Verdecken oder Regeln über die ganze Matrix; optional bis zu zwei verdeckte Felder
10. Drei Ebenen (8 Optionen), mindestens eine davon verpackt; das "?" auf einem schweren Feld (D oder E, siehe "Position des Fragezeichens"); immer ein oder zwei verdeckte Felder, Rauschen optional zusätzlich

- Die Stufe wird dem Nutzer nur als römische Zahl (I–X) neben der Rätselnummer genannt, nie ihre Beschreibung aus dieser Liste, weil diese den Regeltyp verrät.
- Aufstieg und Leben regelt der Abschnitt "Gauntlet". Die Stufe sinkt nie.
- Nie zweimal hintereinander dieselbe Regelkombination oder denselben Anker.
- **Frühere Regeln bleiben erlaubt:** Die Liste nennt, was auf einer Stufe neu dazukommt. Mindestens eine Ebene trägt eine Regel, die auf der aktuellen Stufe genannt ist; welche, wird in jedem Rätsel neu gewählt, gleich verteilt auf die Regeltypen der Stufe, soweit die übrigen Vorgaben (z. B. nach falscher Antwort) es zulassen. Die übrigen Ebenen dürfen auch Regeln früherer Stufen nutzen, und eine Regel mit größerem Schritt schließt die kleineren ein (z. B. auf Stufe V Progression ±2 in der einen Ebene, Latin oder Progression ±1 in der anderen).
- **Regelstufe einer Ebene:** die erste Stufe dieser Liste, auf der ihre Regel vorkommt, mit der Schrittweite (z. B. konstant und Progression ±1: I, Progression ±1 der Eckenzahl und Latin: II, Distribute Three und Progression mit freiem Startwert: IV, Spirale mit einem Ende: IV, Progression ±2: V, XOR: VI). Bei einem Merkmals-Bündel zählt jedes nicht-konstante Merkmal wie eine eigene Ebene.

## Antwortoptionen

Jede Ebene ist ein Merkmal der Optionen. Die Distraktoren zeigen typische Denkfehler pro Ebene: falsche Operation (XOR statt UND, ODER statt XOR, NAND statt NOR), Differenz in falscher Richtung (Feld 2 minus Feld 1), Nachbearbeitung oder Umkehr vergessen (ODER statt NOR, XOR statt XNOR), Vorzeichen vertauscht, falsche Drehrichtung, falsche Variante bei Latin oder Distribute Three, falsch gezählt, falsche Schrittweite (±1 statt ±2, ±2 statt ±3), Progression eine Stufe zu weit oder in die falsche Richtung, bei veränderlicher Schrittweite konstanter Schritt statt wachsendem bzw. schrumpfendem oder "konstant" wegen des Schritts 0, Arithmetik mit vertauschtem Vorzeichen auf der Skala, bei Umkehraufgaben die Operation vorwärts statt umgekehrt gerechnet (z. B. Feld 2 + Feld 3 statt Feld 3 − Feld 2), sofern das einen anderen Wert ergibt; bei überlagerten Ebenen zusätzlich eine Ebene vergessen oder die Deckung nicht berücksichtigt; bei verdeckten Feldern zusätzlich die Lösung einer Alternativregel, die nur zur vollständig sichtbaren Zeile bzw. Spalte passt und an der teilweise sichtbaren scheitert; bei versteckten Merkmalen die sichtbare Zahl (Linien bzw. Formen) statt der versteckten gezählt; bei Auf- oder Abbau und Spirale ein Strich zu viel oder zu wenig, das falsche Ende fortgesetzt oder bei zwei Enden nur eines; bei Bewegung Geschwindigkeit oder Richtung der beiden Elemente vertauscht; bei Vorder- und Hintergrund die falsche Form vorne; bei Kopplung eine verschobene Kopplung (z. B. Punkte = Ecken − 1).

- **1 Ebene:** 4 Optionen = Lösung + 3 verschiedene plausible Fehler dieser Ebene.
- **2 Ebenen:** 8 Optionen = vollständiges 2 × 4: eine Ebene mit (richtig, Fehler), die andere mit (richtig, Fehler 1, Fehler 2, Fehler 3). Alle 8 Kombinationen kommen vor. Die Ebene mit der höheren Regelstufe (siehe "Schwierigkeit") bekommt die 4 Ausprägungen, damit unter den verbleibenden Optionen die schwerere Regel wirklich gelöst werden muss. Bei gleicher Regelstufe wird in jedem Rätsel neu und je mit 50 % gewählt. Hat eine Ebene weniger als 4 plausible Ausprägungen (Lösung + 3 Fehler; z. B. Strichstärke, Füllfarbe oder die Linienart auf Stufe III–IV mit je 3 Werten), bekommt die andere die 4 Ausprägungen; das geht der Regelstufe vor. Zwei Ebenen mit je höchstens 3 Ausprägungen nicht kombinieren.
- **3 Ebenen:** 8 Optionen = vollständiges 2 × 2 × 2.
- Mehr als 3 Ebenen nicht verwenden.
- Gekoppelte Merkmale (z. B. Füllung folgt aus der Punktzahl) bleiben in jeder Option in sich stimmig und zeichenbar (keine Duplikate), außer die Kopplung ist selbst die geprüfte Regel.
- Position der richtigen Option in jedem Rätsel zufällig und gleich verteilt wählen.
- Rauschmerkmale sind kein Merkmal der Optionen-Matrix: Sie werden in jeder Option neu und nach demselben Verfahren gezogen wie in den Feldern.

## Verifikation (Pflicht vor jedem Rätsel)

Jedes Rätsel geht vor der Grafik durch den Prüfer [verify.mjs](verify.mjs) (Quelle: `tools/verifier`). Er probiert für jede Ebene alle Regeln des Baukastens aus, auch nicht naheliegende: alle 16 Booleschen Funktionen mit Symmetrien und Komplement, alle Schrittweiten und Richtungen bis zu den Diagonalen, Rechenregeln auf abgeleiteten Zählwerten (Anzahl gesamt und je Bereich). Verdeckte Felder und das "?" belegt er per Brute Force.

1. Das Rätsel als JSON ins Scratchpad schreiben:
   - `level` (1–10), `anchor`, `question` (`{ "row", "column" }`, 0-basiert), `hidden` (Liste von Positionen), `answer` (Index der richtigen Option)
   - `features`: je Merkmal `name`, `kind`, `role` (`layer`, `constant` oder `noise`), `rule` (Regel-ID, bei `noise` weglassen), optional `attribute` und `values` als 3×3-Raster. `attribute` nennt das gezeichnete Merkmal, wo es für die Prüfung zählt: `corners` (Eckenzahl der Form, Progression ab Stufe II), `size` (kein ±3), `lineStyle` (Linienarten nach Stufe), `rotation` (Drehung als Rauschen)
   - `kind` ist `{ "type": "nominal", "values": [...] }` (Werte als Namen), `{ "type": "ordinal", "min", "max" }`, `{ "type": "cyclic", "size" }` `{ "type": "placeset", "layout" }` (Werte als Listen belegter Plätze; Layouts `corners4`, `edges4`, `grid2x2`, `grid3x3`, `ring8`, `halves6`) oder `{ "type": "symbols", "layout" }` für Rechnen mit Symbolwerten (Werte als Liste mit einer Ziffer pro Platz: 0 leer, 1 und 2 die beiden Symbole; Regeln `symbolSum` und `symbolDifference(order=firstMinusSecond|secondMinusFirst)`, optional mit `post`) oder `{ "type": "sides", "capacity" }` für Seite als Vorzeichen (eine Ebene pro Farbe; Wert ist die Nettozahl: Elemente auf der Plus-Seite minus Elemente auf der Minus-Seite, höchstens `capacity` pro Seite; Regeln `sideSum` und `sideDifference(order=…)`, optional `post=swap`; die Lage der Trennlinie spielt für den Prüfer keine Rolle)
   - `options`: je Option die Werte **aller** Merkmale, auch der Rauschmerkmale
   - optional `history` mit `question`, `rules`, `anchor` und `answer` (Buchstabe) des vorigen Rätsels
   - Regel-IDs haben die Form `familie(parameter)/richtung` mit der Richtung `row`, `column`, `diagonal`, `antiDiagonal` oder `matrix`, z. B. `latin/row`, `progression(start=free,step=2)/row`, `setOperation(op=xor,post=mirrorTopBottom)/column`. Die vollständige Liste steht in `tools/verifier/README.md`.
2. `node .claude/skills/matrix-gauntlet/verify.mjs <rätsel.json> --widget-out <widget.json>` ausführen.
   - **Exit 0:** Das Rätsel ist gültig. Warnungen lesen; sie betreffen Alternativen, auf die keine Option zeigt, oder Distraktoren ohne erklärbaren Denkfehler.
   - **Exit 1:** Ein Prüfer schlägt an. Die Meldung nennt die Gegenregel und die Option, zu der sie führt. Daten ändern und erneut prüfen, nie die Meldung übergehen.
   - **Exit 2:** Eine Regelfamilie wird nicht unterstützt (z. B. überlagerte Ebenen, Kopplung, Bestandsliste, Verdecken, Spiralen mit zwei Enden). Die übrigen Prüfungen sind gelaufen; die gemeldete Ebene nach der Liste unten von Hand prüfen, wie bisher mit einem Skript.
3. Die Info-Meldungen von `distractors` nennen, aus welcher Regel ein falscher Wert entsteht. Sie dienen als Grundlage für den Stichpunkt zum Denkfehler in der Auflösung.

**Grenze:** Der Prüfer löst jedes Merkmal für sich. Eine Alternative, die eine Ebene durch ein anderes Merkmal erklärt, erkennt er nicht; bei gekoppelten Merkmalen von Hand nachprüfen.

Der Prüfer setzt die folgenden Punkte um; für Regelfamilien mit Exit 2 gelten sie weiterhin als Checkliste:

- Jede Regel gilt in allen vollständigen Zeilen bzw. Spalten (assert).
- Naheliegende Alternativregeln gelten **nicht**: andere Mengenoperationen (bei Teilmengen-Fällen aufpassen, dass Differenz und XOR nicht zusammenfallen), andere Richtung, ohne Nachbearbeitung bzw. ohne Umkehr, Differenz in umgekehrter Richtung, mit vertauschtem Vorzeichen, Summe statt Differenz, bei Latin und Distribute Three ein Wert, der in keiner anderen Zeile vorkommt. Ergibt eine Alternative eine andere Lösung, Daten ändern.
- **Alle Fälle sichtbar:** Bei Regeln, die Werte pro Platz verknüpfen, kommt in den vollständigen Zeilen bzw. Spalten jeder Fall der Rechentabelle mindestens einmal vor: bei Symbolwerten 1 + 1, 1 + 2 und 2 + 2, bei Seite als Vorzeichen das gegenseitige Aufheben.
- Lösung aus den Regeln berechnen. Dazu das Feld mit dem "?" wie ein verdecktes Feld behandeln: alle Werte aus dem Wertebereich des Platz-Modells durchprobieren; genau einer darf alle Regeln erfüllen. Die Position des "?" ist für jede Ebene zulässig (siehe "Position des Fragezeichens").
- Genau eine Option entspricht der Lösung, alle Optionen sind verschieden.
- **Jede Regel nötig:** Für jede Ebene gibt es eine Option, die nur diese Ebene verfehlt.
- **Keine Mehrheit:** Für jedes Merkmal kommt der Wert der Lösung nicht häufiger vor als der häufigste falsche Wert.
- **Kein Mittelpunkt:** Die Lösung hat nicht als einzige die kleinste Summe der Merkmalsabstände zu allen anderen Optionen. Dasselbe innerhalb jeder Ebene: Die richtige Ausprägung ist nicht als einzige allen anderen Ausprägungen dieser Ebene am nächsten (z. B. nicht 5 Punkte bei den Fehlern 4, 6 und 7).
- **Eindeutige Zerlegung:** Bei überlagerten Ebenen lässt sich jedes Feld und jede Option nur auf eine Weise in die Ebenen zerlegen. Sonst gibt es mehrere gültige Lösungen.
- **Schrittweite und Richtung:** Bei Progression ergibt keine andere Schrittweite (±1/±2/±3) und keine andere Richtung dieselben vollständigen Zeilen bzw. Spalten. Bei veränderlicher Schrittweite ergibt keine konstante Progression dieselben sichtbaren Felder; auf dem Umlauf werden Schritte dabei modulo der Platzzahl verglichen.
- **Skalen-Grenzen:** Alle Werte in Feldern und Optionen liegen innerhalb der Skala.
- **Rauschen ohne Muster:** Das Rauschmerkmal bildet in keiner Zeile, Spalte oder Diagonale zufällig eine Regel (konstant, Latin, Distribute Three, Progression). Sonst neu ziehen.
- **Rauschen verrät nichts:** Die richtige Option ist bei keinem Rauschmaß (z. B. Zahl verschiedener Winkel im Feld) die einzige mit dem kleinsten oder größten Wert.
- **Zusammenstöße:** Landen zwei Elemente auf demselben Platz, muss eine Regel festlegen, was passiert (z. B. Vereinigung bei überlagerten Ebenen, Verdecken: das obere bleibt sichtbar, XOR: Auslöschung). Ohne solche Regel sind Zusammenstöße verboten, weil das Bild sonst mehrdeutig wird. Ist Verdecken oder Deckung Teil der Regel, muss es im Rätsel mindestens einmal sichtbar vorkommen, damit es erschlossen werden kann.

- **Lösbarkeit trotz Verdeckung:** Alle obigen Prüfungen nur mit den sichtbaren Feldern durchführen. Dazu jede mögliche Belegung der verdeckten Felder aus dem Wertebereich des Platz-Modells durchprobieren und mit jeder Kombination von Regel-Kandidaten pro Ebene kombinieren (Baukasten-Regeln, beide Richtungen, Schrittweiten). Jede Kombination, die mit den sichtbaren Feldern vereinbar ist, muss dieselbe Lösung liefern. Außerdem muss mindestens eine Alternativregel mit einer vollständig sichtbaren Zeile bzw. Spalte vereinbar sein und erst an einem teilweise sichtbaren Feld scheitern.
- **Keine Abkürzung unter der Stufe:** Keine Regel niedrigerer Stufe, auch auf abgeleiteten Zählwerten (Anzahl gesamt oder je Bereich), führt zusammen mit den anderen Ebenen allein zur Lösung. Beispiel: Bei ODER mit Spiegelung ist die Schnittmenge in jeder Zeile gleich groß, dann gilt nebenbei auch die Zählregel c = a + b − k. Lässt eine solche Abkürzung mehrere Optionen übrig, blockiert mindestens eine falsche Option sie (gleiche Anzahl, andere Plätze). Eine einzelne Ebene darf leichter lösbar sein, solange eine andere Ebene die Regel der Stufe weiterhin braucht (der Prüfer meldet das als Warnung).

Die Grafik erst nach Exit 0 (bzw. Exit 2 und bestandener Handprüfung) zeigen. Die Daten im Widget stammen 1:1 aus der Datei von `--widget-out`: Sie enthält weder die verdeckten Felder noch das "?" noch die Lösung, damit nichts davon im Quelltext landet.

## Darstellung

Mit dem Visualizer (`show_widget`) als HTML-Widget zeichnen, nach einmaligem Laden des `interactive`-Moduls über `read_me`:

- Ein SVG mit 3x3-Raster und "?" im fehlenden Feld, mit `width` und `height` in px statt in Prozent (Zellgröße und Rahmen siehe "Maße").
- Verdeckte Felder mit einer Schraffur füllen: SVG-`<pattern>` mit 45°-Linien im Abstand von ca. 8 px, Strichfarbe `var(--border-strong)`, ohne "?" und ohne Inhalt. Die Daten verdeckter Felder nicht ins Widget schreiben, auch nicht versteckt, damit sie nicht im Quelltext stehen.
- Darunter die Buttons, mit ca. 20 px Abstand zum Raster. Jeder Button zeigt eine Zelle von 100 × 100 px wie im Raster, der Buchstabe darunter; den Rahmen der Zelle innen zeichnen, damit die Vorschau genau 100 px bleibt und nicht skaliert wird. Höchstens 4 Buttons pro Zeile; ist weniger Platz, brechen sie in weitere Zeilen um. Klick ruft `sendPrompt("Rätsel N: Meine Antwort ist X")` auf.
- Daten als JS-Arrays plus eine Funktion `cell(g, cx, cy, ...)`, die für Raster und Optionen gleich verwendet wird. Plätze als Koordinatentabelle relativ zum Anker bzw. Rahmen.
- Drehung (Regel oder Rauschen): Formen aus `drawShape()` über die Option `rotation`, andere Elemente per `transform="rotate(w, cx, cy)"` um ihren Mittelpunkt.
- Formen mit Kontur (Kreis, Tropfen, Linse, Vielecke) mit `drawShape()` aus [shapes.js](shapes.js) zeichnen, auch in den Optionen. Die Datei vor dem ersten Widget lesen und unverändert ins Script übernehmen; sie legt Form, Linienart und Strichstärke fest. Aufruf: `drawShape(svg, { type, center: [x, y], radius, lineStyle, strokeWidth, fill, rotation })` mit `type` = Eckenzahl (0 Kreis, 1 Tropfen, 2 Linse, 3–8 Vieleck), `lineStyle` = `solid`, `longDash`, `shortDash`, `dashDot`, `dotted`, `wavy` oder `zigzag`, `strokeWidth` = 1, 2.5 oder 4.5 (dünn, mittel, dick), `rotation` in Grad. `center` ist die Mitte der Ausdehnung; `circumcenter(options)` gibt für dieselben Optionen den Mittelpunkt des Umkreises zurück.
- Sektoren-Füllung: Die Stücke als Pfade von `circumcenter()` aus bilden und mit einer Kopie des Pfads beschneiden, den `drawShape()` zurückgibt (`clipPath`), die Kontur darüber zeichnen; gefüllte Stücke `var(--text-primary)`, leere `var(--surface-1)`, alle Trennlinien und die Kontur dünn in `var(--text-primary)`, damit sich die Stücke zählen lassen.
- Farben sonst nur über CSS-Variablen: Linien und Schwarz `var(--text-primary)`, Weiß `var(--surface-1)`, Grau `#888780`, Hilfslinien `var(--border-strong)`, damit der Dark Mode funktioniert.
- Den Lösungsbuchstaben nirgends im Widget anzeigen oder in Labels verraten.
