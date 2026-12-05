# Uitbreiding naar 400 artikelen per categorie

## Doel

De kennisbank krijgt minimaal 400 unieke artikelen in elk van de 11 categorieën A–K: 4.400 artikelen totaal. De artikelen blijven Nederlandstalig, praktisch bruikbaar en volgen `docs/AUTHORING.md`. Een hogere telling is geen doel op zichzelf: kies alleen onderwerpen die nog niet goed gedekt zijn.

## Voortgang

Stand na build op 2026-12-01. De huidige dataset bevat 400 artikelen; er zijn dus nog 4.000 artikelen nodig om alle categorieën op 400 te brengen.

| Cat. | Categorie | Huidig | Doel | Nog nodig |
|---|---|---:|---:|---:|
| A | Windows, clients en endpoints | 28 | 400 | 372 |
| B | Windows Server en systeembeheer | 37 | 400 | 363 |
| C | Linux | 37 | 400 | 363 |
| D | Netwerken | 42 | 400 | 358 |
| E | Virtualisatie en infrastructuur | 30 | 400 | 370 |
| F | Applicatiebeheer en databases | 38 | 400 | 362 |
| G | Automatisering en scripting | 29 | 400 | 371 |
| H | Security en incidentrespons | 33 | 400 | 367 |
| I | Servicedesk en troubleshooting | 35 | 400 | 365 |
| J | Ontwerp, documentatie en beheer | 29 | 400 | 371 |
| K | Cisco | 62 | 400 | 338 |
| **Totaal** |  | **400** | **4.400** | **4.000** |

## Werkwijze

- Geef batches aan aparte categorieën of categoriecombinaties, met eigen Markdownbestanden onder `content/`.
- Controleer bestaande artikel-ID's en titels vóór het schrijven; voeg per artikel één nieuw, specifiek onderwerp toe.
- Gebruik bestaande `related`-ID's, geldige categorieën, bronvermelding en passende verificatiestatus.
- Markeer twijfelpunten met `[!VERIFIEER]`; verzin geen commando's, parameters, foutcodes of leveranciersclaims.
- Bouw na elke afgeronde ronde met `npm run build` en werk deze tabel bij.

## Huidige aanvullingsbestanden

De batchbestanden gebruiken naamgeving per werkstroom en kunnen meerdere categorieën combineren. Gebruik `content/*batch*.md` en `content/*400-batch*.md` voor het volledige overzicht; controleer de categorie in de frontmatter.
