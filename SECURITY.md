# Beveiliging

Stand: 2026-12-05.

## Model: alleen-lezen site, beheer via GitHub

Technical Reference is een statische site zonder server, database of API. Daardoor is er voor bezoekers niets om te wijzigen.

| Wie | Kan | Kan niet |
|---|---|---|
| Bezoeker | Artikelen lezen, zoeken, filteren, code kopiëren, exporteren (JSON/Markdown) | Artikelen of categorieën toevoegen, wijzigen of verwijderen; er is geen formulier, geen API en geen opslag die dat toelaat |
| Beheerder | Artikelen in `content/` wijzigen, `npm run build` draaien, committen en pushen | |

De bescherming van schrijfacties ligt dus bij **GitHub**: alleen accounts met schrijfrechten op de repository kunnen de inhoud veranderen. Het beheerdersportaal is de repository zelf. Er is bewust geen eigen inlogsysteem gebouwd: een zelfgebouwde login, sessie en tweede factor zou meer risico toevoegen dan wegnemen bij een site zonder server.

### Wat er in de site is aangepast

- Verwijderd uit `js/app.js`: editor (`#/new`, `#/edit/<slug>`), "Verwijder", import, herstel van verborgen artikelen, reset en de lokale opslag van eigen artikelen (`tkb.user.v1`).
- `#/new` en `#/edit/...` tonen alleen de melding "Alleen-lezen".
- "Beheer" in het menu heet nu "Info en export" (adres blijft `#/beheer`) en bevat alleen status en export.
- Content-Security-Policy in `index.html`: alleen scripts, stijlen en data van de eigen site; geen inline scripts, geen `eval`, geen plugins, geen `<base>`-manipulatie.
- Alle tekst uit artikelen werd al geëscaped bij het weergeven (zie `tests/markdown.test.cjs`); ruwe HTML en `javascript:`-links worden nooit uitgevoerd.

Een bezoeker die eerder lokaal artikelen had gemaakt, heeft nog de oude sleutel `tkb.user.v1` in de eigen browser. De site leest die niet meer; hij wordt niet automatisch gewist.

## Eerste beheerder inrichten

1. Gebruik een persoonlijk GitHub-account met een sterk, uniek wachtwoord.
2. Zet een **passkey** of beveiligingssleutel aan (Settings > Password and authentication). Dat is phishingbestendig. Een authenticator-app (TOTP) is het minimum; vermijd sms.
3. Bewaar de herstelcodes offline. Herstel van het account is even gevoelig als inloggen.
4. Maak de repository aan en push de bestanden. Controleer eerst dat `git status` geen `.claude/`, `.impeccable/` of `.env`-bestanden toont (`.gitignore` sluit ze uit).
5. Beveilig de hoofdbranch (Settings > Rules > Rulesets of Branches):
   - geen force push en geen verwijderen van de branch;
   - de CI-controle "Controle / check" moet slagen voor een merge;
   - bij meerdere beheerders: wijzigingen via een pull request met minimaal één review.
6. Geef alleen beheerders schrijfrechten (Settings > Collaborators). Lezers hebben geen account nodig.
7. Zet onder Settings > Code security de GitHub **secret scanning** en **push protection** aan, als die voor de repository beschikbaar zijn.
8. Gebruik je GitHub Pages: zet "Enforce HTTPS" aan.

Er bestaat geen standaardaccount, standaardwachtwoord of beheertoken in de code.

## Geheimen

De site heeft **geen geheimen nodig**: geen API-sleutels, databasewachtwoorden of omgevingsvariabelen. Daarom is er ook geen `.env.example`.

- `.gitignore` sluit `.env*`, sleutelbestanden (`*.pem`, `*.key`, `*.p12`, `*.pfx`), `secrets/` en lokale toolmappen uit.
- `scripts/scan-secrets.mjs` zoekt naar bekende tokenformaten (GitHub, AWS, Google, Slack, Stripe, JWT, private keys, wachtwoorden in connection strings en `.env`-regels). Vondsten worden gemaskeerd getoond. Voorbeeldwaarden in artikelen zoals `VervangDoorSecret` worden overgeslagen.
- De scan draait lokaal met `npm run scan` (ook in `npm run check`) en in CI (`.github/workflows/ci.yml`, alleen leesrechten).
- Komt er ooit een echt geheim in een commit, dan is verwijderen uit het bestand niet genoeg. Trek het geheim in bij de uitgever, maak een nieuw aan en schoon de Git-geschiedenis op (bijvoorbeeld met `git filter-repo`).

Bij het opzetten was de map nog geen Git-repository, dus er is geen geschiedenis waarin iets gelekt kan zijn.

## Cryptografie en post-quantum

- De site gebruikt zelf **geen cryptografie**: geen RSA, geen versleuteling, geen handtekeningen. Er is niets dat versleuteld of ondertekend hoeft te worden. Een test bewaakt dit (`tests/security.test.cjs`).
- ML-KEM (FIPS 203), ML-DSA (FIPS 204) en SLH-DSA (FIPS 205) zijn daarom niet toegepast. ML-KEM is geen inlogmethode; ML-DSA zou pas zinvol zijn als bezoekers de herkomst van een downloadbestand moeten kunnen controleren.
- De TLS-verbinding regelt de hosting. Welke sleuteluitwisseling GitHub Pages gebruikt, is **niet gecontroleerd**. Controleren kan in Chrome of Edge: DevTools > Security (of Privacy and security) > Connection. `X25519MLKEM768` betekent hybride post-quantum-sleuteluitwisseling.
- Lokaal getest: Node.js 26.13.1 met OpenSSL 3.5.9 kan sleutels maken voor `ml-kem-768`, `ml-dsa-65` en `slh-dsa-sha2-128s`.

## Wachtwoordscherm voor geheime stijlen

De geheime stijlen vragen eerst een wachtwoord (codevakje naast de stijlkiezer, `codeForm` in `js/app.js`). Elk geheim thema heeft een eigen wachtwoord van maximaal 5 tekens, passend bij het thema. Na inloggen blijft dat thema geldig tot de browser of het tabblad sluit (`sessionStorage`, sleutel `tkb.auth.v1`, een lijst met ontgrendelde thema-id's).

**Dit is geen beveiliging.** De site is statisch en de code is openbaar. In de code staat alleen een FNV-1a-hash van het wachtwoord, geen leesbare tekst, maar die hash is niet cryptografisch en met een korte proef te raden. Wie de broncode leest of `sessionStorage` aanpast, komt erlangs. De geheime stijlen veranderen alleen het uiterlijk; ze geven geen toegang tot extra gegevens. Gebruik dit wachtwoord nergens anders.

## Lokale server (`scripts/serve.mjs`)

Alleen bedoeld voor ontwikkelen; luistert op `127.0.0.1`.

- Alleen `GET` en `HEAD`; andere methoden krijgen `405`.
- Paden buiten de projectmap, verborgen bestanden en mappen (`.git`, `.claude`, `.env`) en `scripts/` en `tests/` krijgen `403`. De oude controle liet een pad als `/..%2fTechnical-Reference-kopie/...` door naar een map naast het project; dat is gerepareerd.
- Headers: CSP met `frame-ancestors 'none'`, `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy`, `Permissions-Policy`, `Cross-Origin-Opener-Policy`.

## Tests

`node --test tests/` (55 tests). Beveiligingstests staan in `tests/security.test.cjs`.

| Scenario | Resultaat |
|---|---|
| Interface bevat geen editor, verwijder- of importfunctie | Geslaagd |
| `#/new` en `#/edit` tonen alleen een melding | Geslaagd (code) en in de browser bekeken |
| Lokale opslag alleen voor stijl, zoekgeschiedenis, meldingen en of het menu "Meer" zichtbaar is | Geslaagd |
| `POST`, `PUT`, `DELETE`, `PATCH` naar de lokale server geven `405` | Geslaagd |
| Padtraversal, verborgen mappen, `scripts/`, `tests/`, null-byte geven geen bestand | Geslaagd |
| Beveiligingsheaders aanwezig | Geslaagd |
| CSP zonder `unsafe-inline`, `unsafe-eval` of `*`; geen inline scripts of event-handlers | Geslaagd |
| XSS via artikelinhoud (bestaande markdown-tests) | Geslaagd |
| Geheimenscan op de hele map | Geslaagd, geen vondsten |
| Geen RSA of andere cryptografie-API in de site | Geslaagd |
| Bestaande lees- en zoekfunctionaliteit | Geslaagd (bestaande tests) en in de browser bekeken |

Niet van toepassing, omdat er geen server, login of database is: anonieme API-aanroepen naar een backend, gebruikers zonder beheerrechten, raden of hergebruiken van verificatiecodes, ingetrokken sessies, CSRF op beheeracties, starten zonder geheim, rechtstreekse databasetoegang.

Niet uitgevoerd: branchbeveiliging, passkey en de CI-workflow op GitHub. De repository bestaat nog niet.

## Resterende risico's

- **GitHub-account van de beheerder.** Wie dat account overneemt, kan de inhoud wijzigen. Gebruik een passkey en branchbeveiliging.
- **GitHub Pages kan geen eigen headers sturen.** De CSP werkt via de meta-tag, maar `frame-ancestors` (bescherming tegen inbedden in een frame) werkt alleen als header. Het risico is klein: de site heeft geen acties die je via een frame kunt misbruiken.
- **Inhoud en links.** Bronlinks gaan naar externe sites; die zijn niet automatisch gecontroleerd.
- **CI-acties.** `actions/checkout@v5` en `actions/setup-node@v5` zijn op hoofdversie vastgezet, niet op een commit-hash.
