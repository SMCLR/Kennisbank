---
id: kwetsbaarhedenbevindingen-opvolgen
title: Kwetsbaarhedenbevindingen valideren, prioriteren en opvolgen
category: security
subcategory: Kwetsbaarhedenbeheer
description: Een herhaalbare workflow om bevindingen uit kwetsbaarheidsscans te valideren, risico en hersteltermijn te bepalen, eigenaars toe te wijzen en herstel aantoonbaar te verifiëren.
kind: procedure
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Kwetsbaarhedenbeheer, NIST SP 800-40, CVE, CVSS]
tags: [kwetsbaarheid, kwetsbaarhedenbeheer, vulnerability management, scanbevinding, cve, cvss, risico, prioriteren, herstel, remediation, hertest, patchmanagement]
related: [kwetsbaarheden-scannen-nmap, patchmanagement-procedure, technische-risicoanalyse, wijzigingsbeheer-rfc-sjabloon, serverinventarisatie-sjabloon, oplossing-documenteren-escaleren]
status: general
source: NIST SP 800-40 Rev. 4 - Guide to Enterprise Patch Management Planning | https://csrc.nist.gov/pubs/sp/800/40/r4/final | official | gecontroleerd 2026-12-01
---

## Doel

Een scanrapport is input voor herstelwerk, geen definitief oordeel over risico of bewijs dat een systeem kwetsbaar is. Deze procedure helpt een beheerteam iedere relevante bevinding te controleren, in de juiste volgorde te behandelen en pas te sluiten wanneer herstel is aangetoond.

Dit artikel behandelt de workflow na een scan. Voor toestemming, scaninstellingen en Nmap-uitvoer, zie het artikel **Kwetsbaarheden en open poorten scannen met Nmap**. Voor het plannen en uitvoeren van updates, zie **Patchmanagement voor Windows en Linux**.

## Wanneer gebruik je dit?

- Na een geplande kwetsbaarheidsscan, een pentest of een melding van een leverancier.
- Bij het verwerken van een nieuwe CVE die mogelijk systemen in de eigen omgeving raakt.
- Bij het beoordelen van openstaande herstelacties, uitzonderingen en hertests.

## Het proces in zes stappen

| Stap | Uitkomst |
|---|---|
| 1. Registreren | Eén traceerbare bevinding met bron, datum en bewijs |
| 2. Valideren | Bevestigd, niet van toepassing, duplicaat of nader onderzoek nodig |
| 3. Prioriteren | Vastgestelde risicoklasse en afgesproken uiterste datum |
| 4. Toewijzen | Benoemde eigenaar, uitvoerder en eventuele tijdelijke maatregel |
| 5. Herstellen | Geplande, geteste en vastgelegde wijziging |
| 6. Verifiëren en sluiten | Hertestbewijs, functionele controle en sluitbesluit |

## Stap 1: Registreer de bevinding

Maak per asset en kwetsbaarheid een ticket of registeritem. Bewaar voldoende informatie om de bevinding later terug te vinden en opnieuw te controleren:

- Asset-ID, hostnaam, omgeving en IP-adres op het moment van scannen.
- Scanbron, scanprofiel, datum en tijd, en of de scan geauthenticeerd was.
- CVE of ander kwetsbaarheids-ID, indien beschikbaar; scannerplugin of check-ID.
- Getroffen product, component en versie zoals de scanner die rapporteert.
- Scannerernst en bijbehorende score, plus het bewijs of de detectieregel.
- Gekoppelde service, bedrijfsfunctie en bekende eigenaar.
- Status, toegewezen behandelaar, uiterste datum, besluit en verwijzing naar herstel- of hertestbewijs.

Beperk toegang tot scanrapporten en tickets volgens het normale beleid voor technische beveiligingsinformatie. Ze kunnen versies, hostnamen en blootgestelde diensten bevatten.

## Stap 2: Valideer vóór je herstelt

Controleer of de bevinding over het juiste systeem gaat en of de beschreven kwetsbare voorwaarde werkelijk aanwezig is.

1. **Bevestig de asset.** Koppel hostname en IP-adres aan een stabiele asset-ID of inventarisregistratie. Een adres kan inmiddels aan een ander systeem zijn toegewezen.
2. **Controleer product en versie.** Vergelijk de scanwaarneming met de actuele pakket- of applicatie-inventaris en de documentatie van de leverancier. Let op backported patches, aangepaste builds en componenten die alleen in een meegeleverde applicatie zitten.
3. **Controleer de voorwaarde.** Een gevonden versienummer bewijst niet altijd dat de kwetsbare functie aanwezig, ingeschakeld of bereikbaar is. Beoordeel configuratie, modules, platformvariant en eventuele mitigaties.
4. **Beoordeel de scancontext.** Controleer of de scan het bedoelde netwerkpad kon bereiken, of authenticatie werkte en of de test voldoende bewijs gaf. Een time-out of beperkte scan mag niet als afwezigheid van de kwetsbaarheid gelden.
5. **Leg de conclusie vast.** Kies bijvoorbeeld `bevestigd`, `niet van toepassing`, `duplicaat` of `nader onderzoek nodig`. Noteer bewijs, controleur en datum. Sluit een false positive alleen met onderbouwing en volgens de normale reviewregels.

> [!LET OP] Distributies en leveranciers kunnen beveiligingsfixes terugporteren zonder het upstream-hoofdversienummer te wijzigen. Leid kwetsbaarheid daarom niet alleen af uit een banner of versiestring; controleer de specifieke build en advisories van de leverancier.

## Stap 3: Bepaal de prioriteit en hersteltermijn

Gebruik de ernstscore van de scanner als startpunt. Stel de operationele prioriteit vast op basis van de actuele context. Een hoge CVSS-score is relevant, maar geeft op zichzelf geen volledig beeld van het risico voor deze organisatie.

Beoordeel ten minste:

- **Ernst en exploitbaarheid:** impact op vertrouwelijkheid, integriteit en beschikbaarheid; benodigde toegang of interactie; en of betrouwbare informatie wijst op actieve uitbuiting of beschikbare exploitcode.
- **Blootstelling:** publiek bereikbaar, bereikbaar vanaf gebruikersnetwerken, alleen intern of geïsoleerd; en de werking van relevante toegangsbeperkingen.
- **Bedrijfsimpact:** kritikaliteit van de dienst, gevoeligheid van de gegevens, afhankelijkheden en mogelijke gevolgen van uitval of misbruik.
- **Reikwijdte:** aantal getroffen assets, gedeelde componenten en mogelijkheden voor verspreiding naar andere systemen.
- **Herstelbaarheid:** beschikbare leverancierfix, benodigde test, onderhoudsvenster en risico van de wijziging zelf.

Pas vervolgens de door de organisatie vastgestelde risicoklassen en hersteltermijnen toe. Gebruik geen universele deadline die niet door het eigen beleid is vastgesteld. Als beleid nog geen bruikbare termijnen bevat, escaleer dan om een eigenaar en beslisser die een tijdelijke termijn vastleggen.

| Indicatie | Voorbeeld van passende opvolging |
|---|---|
| Directe aandacht | Actieve uitbuiting of ernstige kwetsbaarheid op een publiek bereikbaar, bedrijfskritiek systeem: direct escaleren, blootstelling tijdelijk beperken en een herstelbesluit met korte termijn vastleggen. |
| Hoge prioriteit | Exploiteerbare kwetsbaarheid op een belangrijke dienst of breed gebruikte component: plan herstel binnen de vastgestelde hoge-prioriteitstermijn en volg de voortgang actief. |
| Gepland herstel | Beperkte blootstelling of impact, zonder aanwijzing voor actieve uitbuiting: herstel in de normale patch- of wijzigingscyclus en behoud de afgesproken uiterste datum. |
| Aanvaarde uitzondering | Herstel is tijdelijk niet haalbaar of veroorzaakt groter risico: registreer een goedgekeurde uitzondering met compensatiemaatregelen, eigenaar en vervaldatum. |

Deze voorbeelden vervangen de risicomethode van de organisatie niet. Een openbare dienst met een middelmatige score kan door de context hoger uitkomen; een hoge score kan niet zonder bewijs als direct exploiteerbaar worden bestempeld.

## Stap 4: Wijs eigenaar en actie toe

Wijs de bevinding toe aan een benoemde service- of asseteigenaar en een uitvoerder. De eigenaar beslist over bedrijfsrisico en planning; de uitvoerder voert de wijziging uit. Leg in het ticket vast:

- prioriteit, gekozen herstelactie en uiterste datum;
- verantwoordelijke eigenaar, uitvoerder en escalatiecontact;
- wijzigingsverwijzing, testaanpak en gepland onderhoudsvenster;
- tijdelijke risicobeperking als volledig herstel moet wachten;
- afhankelijkheden, zoals leverancieradvies, applicatietest of herstart.

Kan de organisatie niet herstellen binnen de vastgestelde termijn, registreer dan een formele uitzondering. Noteer minimaal de reden, getroffen assets, restrisico, compenserende maatregelen, bevoegde risicogoedkeurder, verantwoordelijke eigenaar, reviewdatum en vervaldatum. Een uitzondering is tijdgebonden en wordt opnieuw beoordeeld; het is geen definitieve sluiting van de kwetsbaarheid.

## Stap 5: Herstel beheerst

Kies een maatregel die de kwetsbare voorwaarde verwijdert of het risico aantoonbaar verkleint. Dat kan een leverancierpatch zijn, een upgrade, het uitschakelen of verwijderen van een component, een configuratiewijziging of een tijdelijke beperking van bereikbaarheid.

- Volg voor updates het bestaande patchmanagementproces: test waar nodig, plan de wijziging, houd rekening met back-up/herstel en controleer de dienst na installatie.
- Gebruik bij een configuratie- of netwerkmaatregel wijzigingsbeheer, vooral wanneer andere diensten ervan afhankelijk zijn.
- Registreer de geïnstalleerde versie, wijzigings-ID, datum, uitvoerder en relevante testresultaten.
- Als alleen een tijdelijke maatregel mogelijk is, leg dan vast welke aanvalspaden die beperkt en wanneer de definitieve oplossing opnieuw wordt beoordeeld.

## Stap 6: Verifieer en sluit

Een ticket sluit pas wanneer is aangetoond dat de kwetsbare toestand is verholpen, of wanneer een bevoegd besluit de bevinding formeel als niet van toepassing heeft beoordeeld.

1. Voer een nieuwe scan uit op dezelfde asset, met een profiel en toegang die de oorspronkelijke controle kunnen toetsen. Leg scanmoment en resultaat vast.
2. Controleer of de specifieke plugin, CVE of kwetsbare voorwaarde niet langer wordt gemeld. Een algemene scan zonder dezelfde dekking is geen gelijkwaardige hertest.
3. Controleer ook de werking van de dienst en eventuele afhankelijkheden na de wijziging.
4. Als de scanner het resultaat niet betrouwbaar kan vaststellen, gebruik aanvullend bewijs zoals de actuele pakket/build-inventaris, leveranciersadvies en relevante configuratie. Noteer waarom de scan geen beslissend bewijs geeft en wie de controle heeft beoordeeld.
5. Sluit met herstelbewijs, controledatum en naam van de beoordelaar. Verschijnt de bevinding opnieuw, heropen dan het item en onderzoek of de fix niet is toegepast, de verkeerde asset is aangepast of de detectie een andere oorzaak heeft.

## Minimale registratie

| Veld | Vast te leggen waarde |
|---|---|
| Bevinding | CVE/check-ID, product en waargenomen bewijs |
| Asset | Stabiele asset-ID, eigenaar en omgeving |
| Validatie | Bevestigd/niet van toepassing/nader onderzoek, bewijs en controleur |
| Risico | Score als input, contextfactoren, risicoklasse en uiterste datum |
| Actie | Herstelmaatregel, uitvoerder, eigenaar en wijzigingsverwijzing |
| Uitzondering | Reden, goedkeurder, compensatiemaatregel, review- en vervaldatum |
| Verificatie | Hertest of alternatief bewijs, functionele controle en sluitbesluit |

## Veelvoorkomende fouten

- Een scanner-score als enige prioriteitsregel gebruiken en blootstelling of bedrijfsimpact negeren.
- Een gemelde productversie zonder controle van build, configuratie of leveranciersadvies als bewijs behandelen.
- Een bevinding sluiten omdat een update is geïnstalleerd, zonder hertest of ander verificatiebewijs.
- Een niet-geauthenticeerde of onvolledige scan als bewijs gebruiken dat er geen kwetsbaarheid is.
- Een uitzondering zonder eigenaar, goedkeurder, compenserende maatregel of vervaldatum laten voortbestaan.
- Een tijdelijke firewall- of isolatiemaatregel als definitieve oplossing markeren zonder het restrisico opnieuw te beoordelen.

## Controle achteraf

Controleer periodiek of:

- bevestigde bevindingen een eigenaar, prioriteit en uiterste datum hebben;
- urgente bevindingen en items buiten de termijn zijn geëscaleerd;
- uitzonderingen nog geldig zijn en de afgesproken maatregelen actief zijn;
- herstelde items verificatiebewijs bevatten;
- terugkerende bevindingen worden onderzocht op structurele oorzaak, zoals ontbrekend patchbeleid, verouderde assets of onduidelijk eigenaarschap.

Gebruik deze gegevens om de doorlooptijd en achterstallige acties te volgen en het herstelproces te verbeteren. Scan- en ticketcijfers zijn stuurinformatie; controleer dat volledigheid en scanbereik voldoende zijn voordat je ze als maat voor risicoreductie gebruikt.
