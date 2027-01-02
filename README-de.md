# dsh-bankrec

[简体中文](README.md) · [繁體中文](README-zh-TW.md) · [English](README-en.md) · [日本語](README-ja.md) · [한국어](README-ko.md) · [हिन्दी](README-hi.md) · [Español](README-es.md) · [Português](README-pt.md) · [Français](README-fr.md) · [Deutsch](README-de.md) · [Русский](README-ru.md)

**Rein lokales Bankabstimmungs-Plugin für DeepSeek Harness: importiert CSV-, CAMT.053/054/056- und MT940-Auszüge, führt 1:1-Abgleich (exakter Betrag, ≤3 Tage) durch, prüft CAMT-Salden und exportiert ein 3-Blatt-Excel-Arbeitspapier (`Bank / GL / Matches`).**

![dsh-bankrec Ergebniskarte](docs/assets/dsh-bankrec-tool-card-2026-12-13.png)

## Überblick

`dsh-bankrec` importiert Kontoauszüge (CSV, ISO 20022 CAMT.053/054/056, SWIFT MT940) und Hauptbuch-CSVs lokal in Ganzzahl-Cents mit SHA-256-Nachweishash. Es gleicht 1:1 bei identischem Betrag und ≤3 Tagen Datumsabstand ab, weist offene Posten aus, prüft `Anfangssaldo + Buchungen = Endsaldo` bei CAMT-Dateien und exportiert ein `.xlsx`-Arbeitspapier (`Bank`, `GL`, `Matches`) ohne Netzwerkzugriff oder Änderung der Quelldateien.

> **Statushinweis**: Derzeit `alpha` auf öffentlichen synthetischen Testdaten; enthält keine echten Kundendaten.

## Schnellstart

1. Plugin installieren:

```sh
dsh plugin --profile <profile> add dsh-bankrec
```

2. Registrierung prüfen und Schnellstart-Beispiel ausführen:

```sh
# macOS / Linux
dsh --profile <profile> --dump-config | grep dsh-bankrec
# Windows PowerShell
dsh --profile <profile> --dump-config | Select-String dsh-bankrec

node samples/quickstart/run.mjs
```

3. Beispiel-Prompt im Chat senden:

```text
帮我用自带样例跑一次银行流水对账，告诉我匹配了几笔、还有哪几笔没对上，并导出三张表的底稿。
```

![dsh-bankrec Schnellstart-Ausgabe](docs/assets/quickstart.png)

Zum Entfernen: `dsh plugin --profile <profile> remove dsh-bankrec`.

## Kernfunktionen

- **Multiformat-Import**: importiert CSV, CAMT.053, CAMT.054 und MT940 als Ganzzahl-Cents mit SHA-256-Hash.
- **Exakter 1:1-Abgleich & offene Posten**: `bankrec_match` ordnet Bank- und Hauptbuchzeilen bei identischem `amount_cents` innerhalb von ±3 Tagen zu und listet offene Posten beider Seiten.
- **CAMT-Saldo-, IBAN- & CAMT.056-Prüfung**: verifiziert `opening + entries = closing`, prüft IBANs nach ISO 13616 (Mod-97) und listet CAMT.056-Stornoanfragen rein lesend.
- **3-Blatt-Excel-Arbeitspapier**: `bankrec_export` schreibt `$DSH_HOME/storages/dsh-bankrec/exports/<account>-<period>.xlsx`.

## Funktionsweise

![dsh-bankrec Ablaufdiagramm](docs/assets/dsh-bankrec-flow-v5-light.svg)

Bank- und Hauptbuchzeilen werden lokal in `transactions` gespeichert. Der Abgleich übernimmt 1:1-Paare mit gleichem Betrag und ≤3 Tagen Abstand in `matches` und belässt Abweichungen als offene Posten, bevor CAMT-Salden geprüft und das `.xlsx`-Arbeitspapier exportiert werden.

## Befehle, Werkzeuge & Oberfläche

| Werkzeug | Risiko | Zweck |
| --- | --- | --- |
| `bankrec_ingest` | R1 lokal schreibend | Importiert Bank-/Hauptbuch-CSV (`date,amount[,reference]`) |
| `bankrec_ingest_camt` | R1 lokal schreibend | Importiert CAMT.053-XML-Auszüge |
| `bankrec_ingest_camt054` | R1 lokal schreibend | Importiert CAMT.054-Buchungsanzeigen |
| `bankrec_ingest_mt940` | R1 lokal schreibend | Importiert SWIFT-MT940-Auszüge |
| `bankrec_match` | R1 lokal schreibend | Führt 1:1-Abgleich (exakter Betrag, ≤3 Tage) durch und liefert offene Posten |
| `bankrec_reconcile_camt` | R0 nur lesen | Prüft CAMT-Anfangssaldo + Buchungen = Endsaldo |
| `bankrec_export` | R1 lokal schreibend | Exportiert 3-Blatt-`.xlsx` (`Bank` / `GL` / `Matches`) |
| `bankrec_iban_check` | R0 nur lesen | Prüft IBANs nach ISO 13616 (Mod-97) |
| `bankrec_camt056_list` | R0 nur lesen | Listet CAMT.056-Stornoanfragen ohne Ausführung |

## Konfiguration

Keine Schemastery-Konfigurationsschlüssel erforderlich. Details zu `DSH_BANKREC_HOME` und Eingabeformaten siehe [docs/configuration.md](docs/configuration.md).

```yaml
- insert:
    - id: dsh-bankrec
      name: dsh-bankrec
```

## Sicherheitsgrenzen, Berechtigungen & bekannte Einschränkungen

- **Strikt offline**: keine HTTP-, DNS- oder WebSocket-Aufrufe; keine Verbindung zu Banken, ERPs oder Cloud-Diensten; Quelldateien bleiben unverändert.
- **Speichergrenze**: schreibt ausschließlich in `$DSH_HOME/storages/dsh-bankrec` (überschreibbar per `DSH_BANKREC_HOME`).
- **Einsatzbereich**: lokale Abstimmungshilfe; bucht keine Korrekturen und ersetzt kein Wirtschaftsprüfungstestat.

## Kompatibilität

- **DeepSeek Harness**: `>=0.4.0-rc.1 <0.5.0-0` (kompatibel mit `0.4.1-alpha.1` PTC-Standardmodus)
- **Node.js**: `^24.22.3 || >=26.13.1`
- **Laufzeitabhängigkeiten**: `fast-xml-parser`, `fflate`, `zod`

## Erweiterungen & fortgeschrittene Nutzung

Setzen Sie `DSH_BANKREC_HOME` zur Testisolation und führen Sie `node scripts/acceptance.mjs` für alle 11 öffentlichen/synthetischen Akzeptanzprüfungen aus.

## FAQ

- **Warum wurden zwei Buchungen mit identischem Betrag nicht abgeglichen?**
  `bankrec_match` verlangt exakt gleiches `amount_cents` und ≤3 Tage Datumsdifferenz; Abweichungen landen in den offenen Posten.
- **Führt `bankrec_camt056_list` Stornierungen aus?**
  Nein. Es ist ein R0-Nur-Lese-Werkzeug, das Stornoanfragen lediglich auflistet.
- **Was ist bei CAMT-Dateien mit mehreren Konten zu beachten?**
  Übergeben Sie `account_id` explizit an `bankrec_reconcile_camt`.

## Ökosystem & Interoperabilität

Teil der lokalen PerryLink-Finanzsuite neben `dsh-ap-three-way`, `dsh-ar-aging`, `dsh-ar-collection` und `dsh-finclose-workbench`. Vollständiger Katalog in [docs/family.md](docs/family.md).

## Entwicklung & Lizenz

- Lokale Prüfung: `pnpm run check` (`lint`, `typecheck`, `test`, `check:readmes`, `gate:sku06`)
- Lizenz: Apache-2.0 (siehe [LICENSE](LICENSE))
