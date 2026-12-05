# Importspecificatie

Technical Reference importeert artikelen uit JSON- of Markdown-bestanden. Alle regels hieronder komen uit `js/core.js` (`parseImportText`, `parseBundle`, `buildArticle`). Voorbeelden staan in `examples/`.

## Algemeen

- Maximale bestandsgrootte: 10 MB. Maximaal 2000 artikelen per bestand. Maximale lengte van `content`: 200000 tekens.
- Een bestand wordt als Markdown gelezen als de naam op `.md` of `.markdown` eindigt, of als de tekst begint met een regel `---`. Anders wordt het als JSON gelezen.
- Elk artikel wordt apart gevalideerd. Een fout artikel wordt afgewezen met een lijst foutmeldingen; de overige artikelen worden wel geimporteerd.
- Dubbele slugs binnen een bestand worden afgewezen (het eerste artikel blijft).
- Onbekende velden worden genegeerd met een waarschuwing.
- Content wordt nooit als HTML uitgevoerd. Zie [AUTHORING.md](AUTHORING.md) voor de Markdown-opmaak.

## JSON-formaat

Toegestaan zijn een array met artikelen, of een object `{ "schema": "technical-reference/1", "articles": [ ... ] }`. Een afwijkend `schema` geeft een waarschuwing; de import wordt toch geprobeerd.

```json
{
  "schema": "technical-reference/1",
  "articles": [ { "title": "...", "category": "windows", "description": "...", "content": "..." } ]
}
```

## Velden

| Veld | Verplicht | Regels |
|---|---|---|
| `title` | ja | tekst, maximaal 200 tekens |
| `category` | ja | een categorie-id of de letter A t/m K (zie hieronder) |
| `description` | ja | tekst, maximaal 500 tekens |
| `content` | ja | Markdown, maximaal 200000 tekens |
| `slug` of `id` | nee | alleen `a-z`, `0-9` en `-`; standaard afgeleid van de titel |
| `subcategory` | nee | standaard `Algemeen` |
| `platform` | nee | standaard `Platformonafhankelijk` |
| `version` | nee | tekst |
| `difficulty` | nee | `beginner`, `gemiddeld` (standaard) of `gevorderd` |
| `kind` | nee | `command`, `procedure`, `troubleshooting`, `reference` (standaard), `concept`, `script`, `template` |
| `tech` | nee | lijst, maximaal 10 items |
| `tags` | nee | lijst, maximaal 40 items |
| `relatedArticles` | nee | lijst slugs, maximaal 30 |
| `workProcesses` | nee | lijst werkprocescodes |
| `errorCodes` | nee | lijst, maximaal 30 |
| `rights` | nee | tekst over rechten of licentie van de bron |
| `verification` | nee | `official`, `practice` (standaard), `general`, `unverified` |
| `sources` | nee | lijst bronobjecten, maximaal 30 |
| `commands` | nee | extra commando's: strings of `{ "lang": "...", "code": "..." }` |
| `createdAt`, `updatedAt` | nee | datum `JJJJ-MM-DD`; anders vandaag |

Lijsten mogen als JSON-array of als kommagescheiden tekst worden gegeven.

### Categorie-id's

`windows` (A), `windows-server` (B), `linux` (C), `netwerken` (D), `virtualisatie` (E), `applicaties-databases` (F), `automatisering` (G), `security` (H), `servicedesk` (I), `ontwerp` (J), `cisco` (K).

### Werkprocescodes

`B1-K1-W1`, `B1-K1-W2`, `B1-K1-W3`, `B1-K2-W1`, `B1-K2-W2`, `B1-K3-W1`, `B1-K3-W2`, `P2-K1-W1`, `P2-K1-W2`, `P2-K1-W3`, `P2-K2-W1`, `P2-K2-W2`. Andere codes geven de fout `Onbekend werkproces`.

### Bronobject

```json
{ "title": "Naam van de bron", "url": "https://...", "type": "official", "accessed": "2026-01-01" }
```

`title` en `url` zijn verplicht. `url` moet met `http://` of `https://` beginnen. `type` is een van de `verification`-waarden (standaard `general`). `accessed` is vrije tekst, bedoeld als datum.

## Markdown-formaat

Een bestand bevat een of meer artikelen. Elk artikel bestaat uit een frontmatterblok tussen twee regels met alleen `---`, gevolgd door de Markdown-tekst tot de volgende regel met alleen `---` of het einde van het bestand.

```markdown
---
title: Voorbeeld
category: windows
description: Korte beschrijving
difficulty: beginner
status: unverified
tags: [dns, cache]
wp: [B1-K1-W1]
source: Titel | https://example.com/pagina | official | 2026-01-01
---
## Kop

Tekst.
```

Frontmatter-sleutels (hoofdletters maken niet uit): `id`, `title`, `slug`, `category`, `subcategory`, `description`, `platform`, `version`, `difficulty`, `tech`, `tags`, `rights`, `kind`.

Afkortingen: `wp` = `workProcesses`, `related` = `relatedArticles`, `errorcodes` = `errorCodes`, `status` = `verification`, `created` = `createdAt`, `updated` = `updatedAt`.

Lijsten: `[a, b]` of `a, b`. Bronnen: een regel `source: titel | url | type | datum` per bron (type en datum optioneel).

Foutmeldingen bij het parsen: tekst buiten een artikel zonder `---` geeft `verwacht een regel met alleen "---"`; een niet afgesloten frontmatterblok geeft `frontmatter niet afgesloten`.

## Veelvoorkomende foutmeldingen

- `title ontbreekt`, `description ontbreekt`, `content ontbreekt`
- `category onbekend: "..." (kies uit ...)`
- `difficulty moet zijn: ...`, `kind moet zijn: ...`, `verification moet zijn: ...`
- `Onbekend werkproces: ...`
- `bron N: url moet met http:// of https:// beginnen`
- `slug ongeldig (alleen a-z, 0-9 en -): ...`
- `Ongeldige JSON: ...`

## Export en roundtrip

Export naar JSON bevat `schema`, `exportedAt` en alle velden van elk artikel. Export naar Markdown schrijft de frontmatter zoals hierboven. Beide formaten kunnen opnieuw worden geimporteerd. Vermijd een regel met alleen `---` in `content` van een Markdown-bestand; die wordt gezien als het begin van een nieuw artikel.

## Beperkingen

- Het import-formaat controleert niet of bronlinks bestaan of bereikbaar zijn.
- Verwijzingen in `relatedArticles` naar niet-bestaande slugs worden bij de build als fout gemeld; bij import als waarschuwing van de set-controle.
