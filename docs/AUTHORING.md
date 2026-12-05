# Schrijfgids voor artikelen

Artikelen staan als Markdown-bestanden in `content/`. Een bestand mag meerdere artikelen bevatten. Na `npm run build` staan ze in `data/articles.json` en `data/articles.js`. Zie `examples/artikel-voorbeeld.md` voor een volledig voorbeeld en [IMPORT-SPEC.md](IMPORT-SPEC.md) voor alle velden.

## Principes

- Schrijf alleen wat je zeker weet. Verzin geen commando's, parameters, foutcodes, uitvoer of bronnen.
- Weet je iets niet zeker? Zet `status: unverified` en voeg een callout `[!VERIFIEER]` toe.
- Een commando met gevolgen krijgt altijd de juiste vlag (zie hieronder).
- Eén artikel, één onderwerp. Verwijs met `related` naar aanpalende artikelen.

## Frontmatter

Verplicht: `title`, `category`, `description`, en een niet-lege tekst na het frontmatterblok. Aanbevolen: `kind`, `difficulty`, `platform`, `tags`, `wp`, `status` en minstens een `source`.

```markdown
---
id: voorbeeld-slug
title: Titel van het artikel
category: windows
subcategory: Netwerk
description: Een zin die zegt wat het artikel oplost.
kind: troubleshooting
platform: Windows 10/11
difficulty: gemiddeld
tech: [Windows, PowerShell]
tags: [dns, netwerk]
wp: [B1-K1-W1]
related: [andere-slug]
status: official
errorcodes: []
source: Titel van de bron | https://... | official | 2026-01-01
---
```

- `id`/`slug`: alleen `a-z`, `0-9` en `-`. Zonder `id` wordt de slug uit de titel afgeleid.
- `category`: id of letter (zie IMPORT-SPEC).
- `difficulty`: `beginner`, `gemiddeld`, `gevorderd`.
- `kind`: `command`, `procedure`, `troubleshooting`, `reference`, `concept`, `script`, `template`.
- `wp`: werkprocescodes uit IMPORT-SPEC. Gebruik alleen codes die echt bij het onderwerp passen.

## Opmaak

Ondersteund: koppen `#` t/m `####` (de inhoudsopgave toont `##` en `###`), alinea's, **vet**, *cursief*, `inline code`, lijsten (`-`, `*`, `1.`, ook genest), tabellen, citaatblokken en links.

- Links: alleen `http(s)://`, `mailto:`, `#` en relatieve paden. Een `javascript:`-link wordt als gewone tekst getoond.
- Ruwe HTML wordt niet uitgevoerd. Alles wordt als tekst getoond.
- Een horizontale lijn schrijf je als `***`. Een regel met alleen `---` is gereserveerd voor frontmatter.

## Codeblokken en vlaggen

Open een codeblok met drie backticks, gevolgd door de taal en optionele vlaggen:

```markdown
    ```powershell safe
    Get-Date
    ```
```

- Taal (eerste woord): bijvoorbeeld `powershell`, `cmd`, `bash`, `sql`, `python`, `cisco`, `json`, `yaml`, `ini`, `text`. Aliassen zoals `ps1`, `sh`, `mysql`, `tsql`, `yml` worden herkend. Elk codeblok moet een taal hebben (of de vlag `output`).
- Veiligheidsvlag (een van):
  - `safe`: leest alleen, wijzigt niets (badge "Alleen lezen")
  - `change`: wijzigt iets (badge "Wijzigt iets")
  - `danger`: destructief (badge "Destructief")
- `admin`: voor een commando dat verhoogde rechten vereist (badge "Admin vereist"). Zet deze alleen als je zeker weet dat het nodig is.
- `output`: voorbeelduitvoer. Wordt niet gehighlight en niet meegenomen in de commandolijst en het zoeken op commando's. Alleen echte of duidelijk als voorbeeld gemarkeerde uitvoer gebruiken.

Voorbeeld: ` ```bash danger admin `.

Alle commando's uit niet-uitvoerblokken worden automatisch aan het artikel toegevoegd en zijn doorzoekbaar.

## Callouts

Een citaatblok met een label tussen `[!` en `]`:

```markdown
> [!WAARSCHUWING] Tekst
> [!GEVAAR] Tekst
> [!LET OP] Tekst
> [!TIP] Tekst
> [!INFO] Tekst
> [!VERIFIEER] Tekst
```

`WAARSCHUWING`, `GEVAAR` en `LET OP` krijgen de waarschuwingsstijl; `TIP`, `INFO` en `VERIFIEER` hebben een eigen stijl. Andere labels worden gewone citaten.

## Bronnen en statusniveaus

Bron: `source: titel | url | type | datum`. De URL moet met `http://` of `https://` beginnen. De build controleert niet of de link werkt.

Status (`status:` in Markdown, `verification` in JSON) en bron-`type`:

| Waarde | Betekenis |
|---|---|
| `official` | gecontroleerd tegen officiële documentatie |
| `practice` | praktijkvoorbeeld |
| `general` | algemene uitleg |
| `unverified` | nog te verifiëren |

Regel van de build: een artikel zonder bron moet `status: unverified` hebben, anders faalt `npm run build`. Zonder `status` geldt `practice`.

## Beperkingen

- Geen afbeeldingen of ruwe HTML in artikelen.
- Tabelcellen bevatten alleen inline opmaak; geen codeblokken of lijsten.
- Citaatblokken worden op een regel samengevoegd; geen lijsten of codeblokken in een callout.
- Een regel met alleen `---` in de tekst scheidt artikelen.
- Gerelateerde artikelen moeten bestaan; anders faalt de build.
- Slugs moeten uniek zijn over alle bestanden in `content/`.

## Controle voor je een artikel inlevert

1. `npm run build` zonder fouten.
2. `npm test` zonder nieuwe fouten.
3. Elk commando klopt met de bron of staat op `unverified`.
4. Elk codeblok heeft een taal en, waar relevant, een veiligheidsvlag.
