---
id: cisco-show-version-uitvoer-lezen
title: Cisco show version lezen: softwareversie, uptime, herstartreden en geheugen
category: cisco
subcategory: beheer en hardware
description: Regel voor regel uitleg van show version en hoe je de informatie gebruikt bij inventarisatie en storingen.
kind: reference
platform: Cisco IOS / IOS XE
difficulty: beginner
tech: [Cisco IOS, IOS XE]
tags: [cisco, show version, uptime, herstartreden, configuration register]
wp: [B1-K2-W1, B1-K2-W2]
status: general
source: Cisco IOS Command Reference | https://www.cisco.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Met `show version` zie je in één keer welke software draait, hoe lang het apparaat al aan staat, waarom het voor het laatst herstartte en over welke hardware het beschikt. Dit is het eerste commando bij een inventarisatie en bij vrijwel elke storing.

## Opvragen en filteren

```cisco safe
show version
show version | include uptime|reason|returned|System image
show version | include memory|Configuration register
```

## De belangrijkste regels

| Regel in de uitvoer | Betekenis | Gebruik |
|---|---|---|
| `Cisco IOS XE Software, Version ...` | Draaiende softwarerelease | Controle op kwetsbaarheden en upgrades |
| `ROM:` of `BOOTLDR:` | Versie van de bootloader | Relevant bij upgrades en wachtwoordherstel |
| `<hostnaam> uptime is ...` | Tijd sinds de laatste start | Korte uptime wijst op een recente herstart |
| `System returned to ROM by ...` | Hoe het apparaat is herstart | Stroomuitval, reload of softwarefout |
| `System image file is ...` | Bestand waarvan is opgestart | `packages.conf` wijst op install mode |
| `Last reload reason:` | Reden van de laatste herstart | Startpunt voor onderzoek |
| `... bytes of memory` | Beschikbaar werkgeheugen | Vergelijk met de eisen van een nieuwe release |
| `Processor board ID` | Serienummer van het chassis | Supportcontract en documentatie |
| `Configuration register is ...` | Opstartgedrag | Afwijkende waarde nader onderzoeken |

Bij het geheugen staan soms twee getallen, gescheiden door een schuine streep. Het zijn delen van het geheugen met een verschillende functie, dus kijk naar beide en niet alleen naar het eerste.

Een waarde als `0x2142` in het configuration register betekent dat de startup-config bij het opstarten wordt overgeslagen. Dat is bedoeld voor wachtwoordherstel en hoort daarna teruggezet te zijn.

## Switch-tabel onderaan

Op veel Catalyst-switches eindigt de uitvoer met een tabel per switch: aantal poorten, model, softwareversie, image en op IOS XE vaak de opstartmodus (`INSTALL` of `BUNDLE`). In een stack controleer je hier of alle leden dezelfde versie draaien.

```text output
Switch Ports Model          SW Version   SW Image        Mode
*    1 28    C9200L-24T-4G  17.09.04a    CAT9K_LITE_IOSXE INSTALL
     2 28    C9200L-24T-4G  17.09.04a    CAT9K_LITE_IOSXE INSTALL
```

## Controle achteraf

- Noteer hostnaam, model, serienummer, versie en uptime in de documentatie.
- Vergelijk de uptime met bekende onderhoudsmomenten; een onverklaarde herstart onderzoek je verder.
- Controleer of de versie overeenkomt met de standaardrelease van jouw omgeving.
- Controleer bij een stack dat elk lid in de tabel staat en dezelfde versie en modus heeft.
---
id: cisco-show-inventory-serienummers
title: Cisco show inventory: PID's, serienummers en modules vastleggen
category: cisco
subcategory: beheer en hardware
description: Productcodes en serienummers uitlezen met show inventory voor documentatie, licenties en supportcontracten.
kind: command
platform: Cisco IOS / IOS XE
difficulty: beginner
tech: [Cisco IOS, IOS XE, Asset management]
tags: [cisco, show inventory, serienummer, pid, sfp]
wp: [B1-K2-W1, B1-K1-W3]
status: general
source: Cisco IOS Command Reference | https://www.cisco.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

`show inventory` geeft per vervangbaar onderdeel de productcode en het serienummer. Die gegevens heb je nodig voor de assetregistratie, het controleren van een supportcontract en het bestellen van een identiek reserveonderdeel.

## Commando's

```cisco safe
show inventory
show license udi
show interfaces status
```

`show license udi` toont de combinatie van productcode en serienummer die Cisco gebruikt voor licentieregistratie. `show interfaces status` helpt om te zien welk type transceiver in een uplinkpoort zit.

## Uitvoer lezen

```text output
NAME: "Switch 1", DESCR: "C9200L-24T-4G"
PID: C9200L-24T-4G    , VID: V01  , SN: XXX0000X001

NAME: "Switch 1 - Power Supply A", DESCR: "Power Supply Module"
PID: PWR-C5-125WAC    , VID: V01  , SN: XXX0000X002
```

| Veld | Betekenis |
|---|---|
| `NAME` | Plaats van het onderdeel in het apparaat |
| `DESCR` | Omschrijving |
| `PID` | Product ID, de bestelcode |
| `VID` | Version ID, de hardwarerevisie |
| `SN` | Serienummer van dit onderdeel |

## Waar je op let

- Elke stacklid, voeding, netwerkmodule en SFP kan een eigen regel en serienummer hebben.
- Voor een supportaanvraag is meestal het serienummer van het chassis nodig, niet dat van een SFP. Gaat het defect om een los onderdeel, noteer dan beide.
- Niet elk onderdeel meldt zich. Transceivers van andere leveranciers kunnen ontbreken of weinig gegevens tonen, en een vaste ingebouwde voeding staat er mogelijk niet apart in.
- Het serienummer op de sticker hoort overeen te komen met de uitvoer. Controleer dit bij ontvangst van nieuwe apparatuur.

## Vastleggen

Leg per apparaat minimaal vast: hostnaam, locatie, PID, serienummer, softwareversie, aankoopdatum en contractnummer. Je kunt de uitvoer als bestand bewaren en daarna kopiëren:

```cisco change
show inventory | redirect flash:inventory.txt
copy flash:inventory.txt scp:
```

## Controle achteraf

- Het aantal chassisregels klopt met het aantal fysieke switches in de stack.
- Elk serienummer in de registratie is vergeleken met de actuele uitvoer.
- Van elke voeding en module is de PID genoteerd, zodat je het juiste reserveonderdeel kunt bestellen.
- Het tijdelijke bestand op flash is verwijderd als je het niet meer nodig hebt.
---
id: cisco-show-environment-hardwarestatus
title: Cisco hardwarestatus controleren: temperatuur, ventilatoren en voedingen met show environment
category: cisco
subcategory: beheer en hardware
description: Oververhitting, defecte ventilatoren en voedingsproblemen opsporen met show environment en verwante commando's.
kind: troubleshooting
platform: Cisco IOS / IOS XE (Catalyst-switches en ISR-routers)
difficulty: beginner
tech: [Cisco IOS, IOS XE, Hardware]
tags: [cisco, show environment, temperatuur, ventilator, voeding]
wp: [B1-K2-W1, B1-K2-W2]
status: general
source: Cisco IOS XE Command Reference | https://www.cisco.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Je controleert of een apparaat fysiek gezond is. Een defecte ventilator, uitgevallen voeding of te warme patchkast veroorzaakt storingen die niet uit de configuratie blijken.

## Commando's

De beschikbare opties verschillen per platform. Typ `show environment ?` om te zien wat jouw apparaat ondersteunt.

```cisco safe
show environment all
show environment power
show environment fan
show environment temperature status
show platform
show logging | include FAN|TEMP|POWER|PWR|ENV
```

`show platform` geeft op onder andere routers en modulaire switches de status van modules, voedingen en ventilatoren.

## Resultaten beoordelen

| Waarneming | Mogelijke oorzaak | Actie |
|---|---|---|
| Voeding `NOT PRESENT` | Geen tweede voeding geplaatst of niet goed ingeschoven | Controleer of dit zo ontworpen is |
| Voeding defect of zonder ingangsspanning | Kabel los, groep uitgevallen of voeding kapot | Controleer kabel, PDU en groep |
| Ventilator in fout | Defect of geblokkeerd | Vervang de ventilatormodule of start een RMA |
| Temperatuurstatus `YELLOW` | Omgeving te warm of luchtstroom belemmerd | Controleer koeling, stof en vrije ruimte |
| Temperatuurstatus `RED` | Kritieke temperatuur | Direct ingrijpen om uitval of schade te voorkomen |

## Aanpak ter plaatse

1. Kijk naar de statusleds voor systeem, voeding en ventilator.
2. Controleer de ruimtetemperatuur en of ventilatieopeningen vrij zijn.
3. Let op de richting van de luchtstroom: een switch die omgekeerd in het rack hangt kan warme lucht aanzuigen.
4. Controleer bij een voedingsprobleem eerst de eenvoudige zaken: stekker, PDU, UPS en groep.
5. Wissel een hot-swappable voeding alleen als de andere voeding aantoonbaar werkt en genoeg vermogen levert. Let bij PoE op het beschikbare vermogensbudget.

## Structureel bewaken

Neem temperatuur, voedingen en ventilatoren op in je monitoring via SNMP en stuur logmeldingen naar een syslog-server. Dan merk je een uitgevallen redundante voeding voordat ook de tweede uitvalt.

## Controle achteraf

- `show environment all` meldt geen fouten meer en de temperatuur is stabiel.
- Beide voedingen worden als werkend getoond, als het ontwerp redundantie vraagt.
- Er verschijnen geen nieuwe omgevingsmeldingen in de logging.
- De oorzaak en eventuele vervanging staan in het ticket en de documentatie.
---
id: cisco-onverwachte-herstart-crashinfo
title: Cisco-apparaat herstart onverwacht: reload-reden, crashinfo en vervolgstappen
category: cisco
subcategory: troubleshooting
description: Stappenplan om de oorzaak van een onverwachte herstart te achterhalen via de reload-reden, crashinfo-bestanden en logging.
kind: troubleshooting
platform: Cisco IOS / IOS XE
difficulty: gemiddeld
tech: [Cisco IOS, IOS XE, Troubleshooting]
tags: [cisco, reload, crash, crashinfo, core dump]
wp: [B1-K2-W2]
status: general
source: Cisco Troubleshooting documentatie | https://www.cisco.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Je stelt vast of een herstart kwam door stroom, een handmatige opdracht, hardware of een softwarefout, en je verzamelt het bewijs voordat het verloren gaat.

## Stap 1: reden en tijdstip

```cisco safe
show version | include uptime|returned|reason
show clock
show logging
```

| Aanwijzing | Waarschijnlijke richting |
|---|---|
| Herstart door power-on | Stroomonderbreking, controleer UPS, PDU en voeding |
| Reload Command | Iemand heeft herstart of er stond een geplande reload |
| Melding van crash of exception | Softwarefout of hardwaredefect |

Reken het tijdstip terug met de uptime. De logbuffer wordt bij een herstart gewist, dus meldingen van vóór de crash vind je vooral op de syslog-server.

## Stap 2: crashbestanden zoeken

De locatie verschilt per platform. Controleer welke bestandssystemen bestaan en kijk daarin.

```cisco safe
show file systems
dir crashinfo:
dir flash:
dir bootflash:
```

Catalyst 3850 en 9000 hebben meestal een `crashinfo:`-bestandssysteem. Zoek naar bestanden met `crashinfo`, `system-report` of `core` in de naam, vaak ook in een submap `core`. Kies het bestand met de datum van de herstart. In een stack heeft elk lid eigen opslag.

## Stap 3: veiligstellen

```cisco change
copy crashinfo:<bestandsnaam> scp:
show tech-support | redirect flash:showtech.txt
```

Verwijder niets voordat de oorzaak bekend is of de bestanden zijn overgedragen. `show tech-support` levert veel uitvoer en belast het apparaat even.

## Stap 4: beoordelen en handelen

1. Controleer temperatuur en voedingen met `show environment all`.
2. Ga na of kort vóór de herstart iets is gewijzigd: software, configuratie, module of aangesloten apparatuur.
3. Zoek de softwareversie en foutmelding op in de release notes en de bekende bugs van Cisco.
4. Herhaalt de herstart zich of blijft de oorzaak onduidelijk, open dan een TAC-case en voeg de bestanden toe.

> [!VERIFIEER]
> Sommige Catalyst-modellen bewaren aanvullende gegevens in de onboard failure logging (`show logging onboard`). De precieze syntaxis verschilt per model en release.

## Controle achteraf

- De herstartreden en het tijdstip staan in het ticket.
- Crashbestanden zijn buiten het apparaat opgeslagen.
- Na de maatregel loopt de uptime door zonder nieuwe herstart.
- Syslog en NTP zijn ingericht, zodat een volgende keer de meldingen met juiste tijd bewaard blijven.
---
id: cisco-image-bestandsnamen-ontcijferen
title: Cisco IOS- en IOS XE-imagebestandsnamen ontcijferen (universalk9, lite, .bin en .SPA)
category: cisco
subcategory: beheer en hardware
description: De opbouw van Cisco-imagenamen, zodat je het juiste softwarebestand voor platform en functieset kiest.
kind: reference
platform: Cisco IOS / IOS XE
difficulty: gemiddeld
tech: [Cisco IOS, IOS XE]
tags: [cisco, image, universalk9, npe, bestandsnaam]
wp: [B1-K2-W1, B1-K1-W2]
status: general
source: Cisco Software Download | https://www.cisco.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Aan de bestandsnaam lees je af voor welk platform een image bedoeld is, welke versie het is en of er cryptografie in zit. Zo voorkom je dat je een verkeerd bestand naar flash kopieert.

## Voorbeelden

| Bestandsnaam | Platform | Versie |
|---|---|---|
| `cat9k_iosxe.17.09.04a.SPA.bin` | Catalyst 9300, 9400 en 9500 | IOS XE 17.9.4a |
| `cat9k_lite_iosxe.17.09.04a.SPA.bin` | Catalyst 9200 | IOS XE 17.9.4a |
| `isr4300-universalk9.17.09.04a.SPA.bin` | ISR 4300-serie | IOS XE 17.9.4a |
| `c2960x-universalk9-mz.152-7.E.bin` | Catalyst 2960-X | IOS 15.2(7)E |
| `c1900-universalk9-mz.SPA.157-3.M8.bin` | ISR 1900-serie | IOS 15.7(3)M8 |

## Onderdelen van de naam

| Deel | Betekenis |
|---|---|
| `cat9k`, `isr4300`, `c2960x` | Hardwareplatform |
| `lite` (in `cat9k_lite`) | Variant voor de Catalyst 9200-familie, geen uitgeklede versie die je vrij kunt kiezen |
| `universal` | Eén image met meerdere functiesets, geactiveerd via licenties |
| `k9` | Bevat sterke encryptie, nodig voor onder andere SSH en VPN |
| `npe` | No Payload Encryption, voor landen of klanten waar versleuteling van data niet mag |
| `lanbase`, `ipbase` | Functieset bij oudere images |
| `mz` | Draait vanuit RAM (m) en is gecomprimeerd (z) |
| `SPA` | Digitaal ondertekende productie-image |
| `.bin` | Het installatie- of opstartbestand |

## Juiste bestand kiezen

1. Zoek het exacte model op met `show inventory`.
2. Controleer de huidige versie en het bestand met `show version`.
3. Download op de Cisco-site via de pagina van precies dat model.
4. Lees de release notes: geheugen, flashruimte en eventuele ROMMON-eisen.
5. Controleer na het kopiëren de controlesom.

```cisco safe
show version | include System image
dir flash:
verify /md5 flash:<bestandsnaam>
```

Vergelijk de uitkomst met de MD5-waarde op de downloadpagina. Bij een afwijking gebruik je het bestand niet.

## Controle achteraf

- Platformaanduiding past bij het model uit `show inventory`.
- Versie en variant (gewoon of `npe`) zijn bewust gekozen en vastgelegd.
- De controlesom komt overeen met die van Cisco.
- Er is genoeg vrije ruimte op flash en de huidige image blijft beschikbaar voor terugval.
---
id: cisco-iosxe-install-mode-bundle-mode
title: IOS XE install mode versus bundle mode: packages.conf en install-commando's
category: cisco
subcategory: beheer en hardware
description: De twee opstartmodi van IOS XE vergelijken, de actieve modus controleren en met install-commando's werken.
kind: procedure
platform: Cisco IOS XE (onder andere Catalyst 9000)
difficulty: gevorderd
tech: [IOS XE, Cisco IOS]
tags: [cisco, ios xe, install mode, bundle mode, packages.conf]
wp: [B1-K2-W1, B1-K1-W2]
status: general
source: Cisco IOS XE Installation Guide | https://www.cisco.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Je herkent in welke modus een switch opstart en voert in install mode een gecontroleerde upgrade uit.

## Verschil

| Kenmerk | Install mode | Bundle mode |
|---|---|---|
| Opstarten van | `flash:packages.conf` | Het `.bin`-bestand zelf |
| Werking | Packages zijn uitgepakt op flash | Image wordt bij elke start in het geheugen uitgepakt |
| Geheugen en opstarttijd | Zuiniger en sneller | Meer geheugen, trager |
| `install`-functies | Volledig beschikbaar | Beperkt |

Cisco adviseert install mode.

## Modus controleren

```cisco safe
show version | include System image|INSTALL|BUNDLE
show boot
show install summary
```

## Upgraden in install mode

Maak eerst een back-up, plan onderhoudstijd en zet het nieuwe `.bin`-bestand op flash. De opdracht herstart het apparaat.

```cisco change
copy running-config startup-config
install add file flash:cat9k_iosxe.17.09.04a.SPA.bin activate commit
```

Je kunt ook gefaseerd werken met `install add`, `install activate` en na de herstart `install commit`. Zonder commit draait een timer die automatisch terugvalt op de vorige versie.

## Van bundle naar install mode

```cisco change
configure terminal
no boot system
boot system switch all flash:packages.conf
no boot manual
end
write memory
install add file flash:cat9k_iosxe.17.09.04a.SPA.bin activate commit
```

Op routers is de syntaxis `boot system bootflash:packages.conf`; de switch-opties bestaan daar niet.

> [!VERIFIEER]
> Controleer de installatiehandleiding van jouw model en release voor de exacte conversiestappen.

## Oude pakketten opruimen

> [!WARNING]
> Dit wist ongebruikte installatiebestanden. Doe het pas als de nieuwe versie is goedgekeurd en je terugvalbestand elders bewaard is.

```cisco danger
install remove inactive
```

## Controle achteraf

- `show version` toont de nieuwe versie en modus `INSTALL` op elk stacklid.
- `show install summary` toont de versie als committed.
- `show boot` verwijst naar `packages.conf`.
- Uplinks, trunks en beheerverbinding werken.
---
id: cisco-levenscyclus-eos-eol-ldos
title: Cisco-levenscyclus: End-of-Sale, End-of-Life, LDoS en aanbevolen softwarereleases
category: cisco
subcategory: beheer en hardware
description: De mijlpalen in de Cisco-productlevenscyclus en hoe je bepaalt wanneer apparatuur of software vervangen moet worden.
kind: concept
platform: Cisco hardware en software
difficulty: gemiddeld
tech: [Cisco IOS, IOS XE, Lifecycle management]
tags: [cisco, eos, eol, ldos, levenscyclus]
wp: [B1-K1-W1, B1-K1-W3]
status: general
source: Cisco End-of-Life Policy | https://www.cisco.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Je bepaalt op tijd welke apparaten en softwareversies vervangen moeten worden, zodat je niet pas bij een defect of beveiligingslek merkt dat er geen ondersteuning meer is.

## Mijlpalen

Cisco publiceert per productreeks een End-of-Life-aankondiging met een tabel van data.

| Mijlpaal | Betekenis |
|---|---|
| End-of-Life-aankondiging | Start van de afbouwperiode |
| End-of-Sale (EoS) | Laatste dag waarop je het product kunt bestellen |
| End of SW Maintenance Releases | Daarna geen reguliere softwarefixes meer |
| End of Vulnerability/Security Support | Daarna geen beveiligingsfixes meer |
| End of Service Contract Renewal | Laatste moment om een contract te verlengen |
| Last Date of Support (LDoS) | Einde van de ondersteuning, ook door TAC |

Bij hardware ligt LDoS meestal ongeveer vijf jaar na End-of-Sale, maar de aankondiging is leidend. Een apparaat is na EoS dus nog niet direct afgeschreven. Het risico neemt vooral toe na het einde van de beveiligingsondersteuning.

## Softwarereleases

Op de downloadpagina markeert Cisco per platform een aanbevolen release (suggested release, met een ster). Dat is een goed startpunt, niet automatisch de beste keuze: controleer of de functies die jij nodig hebt erin zitten en of er open advisories zijn.

IOS XE kent releases met standaard en met verlengde ondersteuning. Kies voor productie bij voorkeur een release met verlengde ondersteuning, zodat je minder vaak hoeft te migreren.

## Overzicht maken

1. Verzamel model en versie van alle apparaten.

```cisco safe
show inventory
show version | include Version
```

2. Zoek per productcode de End-of-Life-aankondiging op de Cisco-site.
3. Zet EoS, einde beveiligingsondersteuning en LDoS in de assetregistratie.
4. Geef prioriteit aan apparaten aan de netwerkrand en in de kern.
5. Plan budget en vervanging ruim vóór de einddatum, inclusief levertijd en testen.

## Controle achteraf

- Elk apparaat heeft een bekende einddatum of de notitie dat er nog geen aankondiging is.
- Apparaten voorbij LDoS staan als risico geregistreerd met een eigenaar en plan.
- De softwarestandaard per platform is vastgelegd.
- Het overzicht wordt minimaal jaarlijks opnieuw gecontroleerd.
---
id: cisco-psirt-advisories-software-checker
title: Cisco PSIRT-beveiligingsadviezen en de Software Checker gebruiken
category: cisco
subcategory: beveiliging
description: Cisco-securityadvisories lezen en met de Software Checker controleren of jouw IOS-versie kwetsbaar is.
kind: procedure
platform: Cisco IOS / IOS XE
difficulty: gemiddeld
tech: [Cisco IOS, IOS XE, Security]
tags: [cisco, psirt, advisory, software checker, cve]
wp: [B1-K2-W1, B1-K3-W1]
status: general
source: Cisco Security Advisories | https://www.cisco.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

PSIRT (Product Security Incident Response Team) publiceert de beveiligingsadviezen van Cisco. Je bepaalt of een lek jouw apparaten raakt, hoe dringend het is en welke versie het oplost.

## Een advisory lezen

| Onderdeel | Wat je eruit haalt |
|---|---|
| Advisory ID en CVE | Verwijzing voor ticket en rapportage |
| Security Impact Rating en CVSS-score | Ernst, voor het stellen van prioriteit |
| Affected Products | Welke producten en welke configuratie kwetsbaar zijn |
| Workarounds | Tijdelijke maatregelen, als die bestaan |
| Fixed Software | Versies waarin het is opgelost |
| Exploitation | Of misbruik in de praktijk bekend is |

Lees ook de revisiegeschiedenis: een advisory kan later worden aangevuld.

## Software Checker gebruiken

1. Verzamel per apparaat het platform en de exacte versie.

```cisco safe
show version | include Version
show inventory
```

2. Open de Cisco Software Checker via de beveiligingspagina's van Cisco.
3. Kies het besturingssysteem (bijvoorbeeld IOS of IOS XE) en vul de versie in.
4. Bekijk de gevonden advisories en de eerste versie die ze oplost.
5. Let op de versie die alle gevonden problemen samen verhelpt; die kan hoger zijn dan de fix voor één advisory.

## Ben je echt kwetsbaar?

Veel lekken gelden alleen als een bepaalde functie aanstaat. Controleer de voorwaarden uit het advies, bijvoorbeeld voor de webinterface van IOS XE:

```cisco safe
show running-config | include ip http server|ip http secure-server
show ip http server status
```

Raadt het advies aan de webserver uit te zetten en heb je die niet nodig:

```cisco change
configure terminal
no ip http server
no ip http secure-server
end
```

Dit schakelt ook de web-UI uit en kan webauthenticatie raken. Een workaround vervangt de update niet, en bij een actief misbruikt lek controleer je ook op sporen van inbraak volgens het advies.

## Controle achteraf

- Voor elk apparaat is vastgelegd: wel of niet kwetsbaar, met onderbouwing.
- Een workaround is getest en de configuratie is opgeslagen.
- De upgrade is ingepland op basis van ernst en blootstelling.
- Na de upgrade toont `show version` de gecorrigeerde release.
---
id: cisco-tac-case-supportcontract
title: Een Cisco TAC-case openen: supportcontract, ernstniveaus en benodigde gegevens
category: cisco
subcategory: beheer en hardware
description: Een supportaanvraag bij Cisco TAC voorbereiden en indienen, met severity-niveaus en mee te sturen uitvoer.
kind: procedure
platform: Cisco hardware en software
difficulty: beginner
tech: [Cisco IOS, IOS XE, Support]
tags: [cisco, tac, supportcase, severity, supportcontract]
wp: [B1-K2-W2, B1-K1-W1]
status: general
source: Cisco Support | https://www.cisco.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

TAC (Technical Assistance Center) is de technische ondersteuning van Cisco. Met een goed voorbereide aanvraag voorkom je dagen vertraging door vragen om ontbrekende gegevens.

## Voorwaarden

- Een Cisco.com-account.
- Een geldig supportcontract (bijvoorbeeld Smart Net Total Care) of garantie die de gevraagde hulp dekt.
- Het contract is gekoppeld aan jouw account.
- Het serienummer van het apparaat.

Werkt je organisatie via een partner, dan loopt de melding vaak eerst via die partner.

## Ernstniveaus

| Niveau | Situatie |
|---|---|
| S1 | Netwerk of kritieke dienst ligt plat, grote bedrijfsimpact |
| S2 | Ernstige verstoring, belangrijke functies werken slecht |
| S3 | Beperkte hinder, het meeste werk gaat door |
| S4 | Vraag om informatie of hulp bij gebruik |

Kies eerlijk. Bij S1 en S2 bel je het TAC en zorg je dat er direct iemand met toegang tot het apparaat beschikbaar is.

## Gegevens verzamelen

```cisco safe
show version
show inventory
show environment all
show logging
```

```cisco change
show tech-support | redirect flash:showtech.txt
copy flash:showtech.txt scp:
```

Voeg bij een crash ook de crashinfo- of core-bestanden toe. Controleer vóór het versturen op wachtwoordhashes, sleutels en SNMP-communities en volg het beleid van je organisatie voor het delen van gegevens.

## Probleembeschrijving

Beschrijf kort:

1. Wat werkt niet en wat verwacht je?
2. Sinds wanneer, met tijdzone?
3. Wie en wat wordt geraakt?
4. Wat is er vlak daarvoor gewijzigd?
5. Wat heb je al geprobeerd en met welk resultaat?

Voeg een eenvoudig netwerkschema toe met de betrokken poorten.

## Indienen en opvolgen

Maak de case aan in Support Case Manager op de Cisco-site. Noteer het casenummer in je eigen ticket en voeg bestanden toe aan de case. Vraag om escalatie als de impact toeneemt. Is hardware defect, dan kan de engineer een RMA starten; geef daarvoor een afleveradres en contactpersoon door.

## Controle achteraf

- Het casenummer staat in het interne ticket.
- Oorzaak en oplossing zijn vastgelegd voor een volgende keer.
- Het tijdelijke bestand op flash is verwijderd.
- De case is pas gesloten nadat de oplossing is getest.
---
id: cisco-rma-switch-vervangen
title: Defecte Cisco-switch vervangen na een RMA: configuratie, licentie en poorten overzetten
category: cisco
subcategory: beheer en hardware
description: Stappenplan om een vervangende switch met de oude configuratie en minimale onderbreking in te richten.
kind: procedure
platform: Cisco Catalyst (IOS XE)
difficulty: gevorderd
tech: [IOS XE, Cisco IOS, Switching]
tags: [cisco, rma, vervanging, switch, configuratieback-up]
wp: [B1-K2-W2, B1-K1-W2]
status: general
source: Cisco Catalyst documentatie | https://www.cisco.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Je richt de vervangende switch vooraf volledig in, zodat de onderbreking beperkt blijft tot het omhangen van de hardware.

## Stap 1: gegevens van de oude switch

Haal de laatste configuratie uit de back-up. Reageert het oude apparaat nog, leg dan ook dit vast:

```cisco safe
show version
show inventory
show vlan brief
show vtp status
show interfaces status
```

Maak een foto van de bekabeling en label elke kabel met het poortnummer. Bij VTP server of client staan VLAN's niet in de running-config; bewaar dan ook `vlan.dat` of de VLAN-lijst.

## Stap 2: vervanger voorbereiden

Sluit nog geen uplinks aan.

1. Controleer model, poorten en modules.
2. Zet dezelfde softwareversie als op de oude switch.
3. Stel hetzelfde licentieniveau in; dit wordt na een herstart actief.
4. Controleer VTP: zet de switch op transparent als dat bij het ontwerp past, zodat hij geen VLAN-database in het domein kan overschrijven.

## Stap 3: configuratie terugzetten

Kopieer naar de startup-config en niet naar de running-config. Samenvoegen met de fabrieksconfiguratie kan namelijk poorten uit laten staan of regels missen.

```cisco change
copy scp: startup-config
reload
```

Antwoord `no` als gevraagd wordt of de huidige configuratie moet worden opgeslagen, anders overschrijf je de teruggezette versie. Bij een ander model controleer en pas je eerst de interfacenamen aan.

## Stap 4: wat niet vanzelf meekomt

- VLAN's: aanmaken of `vlan.dat` terugzetten.
- SSH-sleutels: opnieuw genereren.

```cisco change
configure terminal
crypto key generate rsa modulus 2048
end
write memory
```

- Certificaten en licentieregistratie: opnieuw controleren.

## Stap 5: omwisselen

Hang de switch in het rack, sluit eerst één uplink aan, controleer trunk en bereikbaarheid en daarna de overige poorten.

## Oude switch opschonen

> [!WARNING]
> Deze opdrachten wissen de configuratie definitief. Voer ze alleen uit op de defecte switch, nadat de vervanger werkt en de back-up gecontroleerd is.

```cisco danger
write erase
delete flash:vlan.dat
reload
```

## Controle achteraf

- `show interfaces status`, `show vlan brief` en `show interfaces trunk` komen overeen met de oude situatie.
- Beheer via SSH, NTP, syslog en monitoring werken.
- Het nieuwe serienummer staat in de registratie en het supportcontract.
- Het defecte apparaat is binnen de RMA-termijn teruggestuurd.
