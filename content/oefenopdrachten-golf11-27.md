---
id: oefenopdracht-smartphone-inschrijven-bedrijfsmail
title: Oefenopdracht: Een smartphone inschrijven in apparaatbeheer en bedrijfsmail instellen
category: oefenopdrachten
subcategory: servicedesk
description: De student begeleidt de inschrijving via de Bedrijfsportal-app en controleert dat Outlook met de juiste beleidsregels werkt.
kind: template
platform: Android of iOS met Microsoft Intune
difficulty: beginner
tech: [Intune, Bedrijfsportal, Outlook]
tags: [oefenopdracht, mdm, intune, smartphone, outlook, inschrijving]
wp: [B1-K1-W1]
status: general
source: Microsoft Intune | https://learn.microsoft.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Je leert een medewerker stap voor stap een smartphone te laten inschrijven in apparaatbeheer en daarna de bedrijfsmail werkend te krijgen. Je legt vast wat je onderweg ziet, zodat een collega het kan herhalen.

## Voorbereiding

- Een testaccount met een Intune-licentie en een testtelefoon die je mag terugzetten.
- Een beleid voor apparaatnaleving en een beleid voor Outlook dat de beheerder al heeft toegewezen aan het testaccount.
- De Bedrijfsportal-app uit de officiële appwinkel van het toestel.

## Opdracht

1. Installeer de Bedrijfsportal-app en meld je aan met het testaccount.
2. Volg de inschrijfstappen in de app en geef alleen de toestemmingen die de app vraagt.
3. Controleer in de app dat het toestel als compliant (voldoet aan het beleid) wordt gemeld.
4. Installeer Outlook, voeg het werkaccount toe en kijk of het toestel een pincode of vergelijkbare beveiliging eist.
5. Stuur een testmail naar jezelf en probeer een bijlage naar een privé-app te delen. Noteer of het beleid dat toestaat.
6. Zoek het toestel op in het beheerportaal en noteer naam, besturingssysteem en nalevingsstatus.

## Wat je vastlegt

| Onderdeel | Waarde |
|---|---|
| Toestelnaam in het portaal | |
| Nalevingsstatus | |
| Eigenaar van het toestel | Bedrijf of persoonlijk |
| Gedrag bij delen naar een privé-app | Toegestaan of geblokkeerd |

## Opruimen

Het uitschrijven van het toestel haalt bedrijfsgegevens van de telefoon. Doe dit alleen op de testtelefoon.

```text danger
Bedrijfsportal > toestel > Verwijderen of Uitschrijven (alleen op het testtoestel)
```

## Controle achteraf

- Het toestel staat in het beheerportaal met status compliant.
- Outlook ontvangt en verstuurt mail met het werkaccount.
- Je hebt vastgelegd welk beleid het delen van bijlagen beperkt.
- Je kunt uitleggen waarom een niet-compliant toestel geen toegang tot bedrijfsmail hoort te krijgen.

---
id: oefenopdracht-blauw-scherm-stopcode-analyseren
title: Oefenopdracht: Een blauw scherm onderzoeken aan de hand van de stopcode en het minidumpbestand
category: oefenopdrachten
subcategory: servicedesk
description: De student zoekt de stopcode op, opent de minidump met WinDbg en wijst het waarschijnlijk betrokken stuurprogramma aan.
kind: template
platform: Windows 10 en 11
difficulty: gevorderd
tech: [WinDbg, PowerShell, Minidump]
tags: [oefenopdracht, bluescreen, stopcode, windbg, minidump, stuurprogramma]
wp: [B1-K1-W2]
status: general
source: Microsoft Windows debugging | https://learn.microsoft.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Je leert na een blauw scherm de oorzaak in te kringen: eerst de stopcode, daarna de minidump, tot je een waarschijnlijk stuurprogramma of onderdeel noemt.

## Voorbereiding

Je hebt een Windows-machine met een minidump uit een eerdere crash, of een dumpbestand dat je docent aanlevert. Installeer WinDbg op de machine waar je analyseert. Bekijk nooit dumps van echte klanten zonder toestemming, want ze kunnen gegevens uit het geheugen bevatten.

## Opdracht

1. Lees de stopcode uit het systeemlogboek en noteer datum en tijd.
2. Controleer of Windows kleine dumps bewaart en zoek de bestanden op.
3. Open de nieuwste minidump in WinDbg en stel het symbolenpad in.
4. Voer de analyse uit en noteer stopcode, proces en de regel met de mogelijke oorzaak.
5. Zoek het genoemde stuurprogramma op in de lijst van geladen modules en bepaal de versie.
6. Formuleer een advies, bijvoorbeeld het stuurprogramma bijwerken of terugdraaien.

## Voorbeeldcommando's

```powershell safe
Get-WinEvent -FilterHashtable @{LogName='System'; Id=1001} -MaxEvents 5 | Format-List TimeCreated, Message
Get-ChildItem C:\Windows\Minidump | Sort-Object LastWriteTime -Descending
```

In WinDbg (bestand openen met Ctrl+D):

```text safe
.symfix
.reload
!analyze -v
lm
```

## Controle achteraf

- Je hebt de stopcode, bijvoorbeeld `DRIVER_IRQL_NOT_LESS_OR_EQUAL` (0xD1), met datum genoteerd.
- Uit `!analyze -v` heb je `MODULE_NAME` en `IMAGE_NAME` overgenomen.
- Je advies noemt een concrete actie en een manier om te testen of het blauw scherm wegblijft.
- Je kunt uitleggen waarom één minidump geen bewijs is en wat je nog meer zou nagaan.

---
id: oefenopdracht-naamgevingsconventie-opstellen
title: Oefenopdracht: Een naamgevingsconventie opstellen voor servers, groepen en accounts
category: oefenopdrachten
subcategory: ontwerp
description: De student stelt eenduidige naamregels op met locatie, functie en volgnummer en toetst die aan een bestaande lijst objecten.
kind: template
platform: Platformonafhankelijk
difficulty: beginner
tech: [Active Directory, Documentatie]
tags: [oefenopdracht, naamgeving, conventie, servers, groepen, accounts]
wp: [P2-K1-W1]
status: unverified
---

## Doel

Je leert dat een goede naam in één blik vertelt wat iets is en waar het staat. Je stelt regels op en test of ze in de praktijk standhouden.

## Voorbereiding

Je krijgt een lijst met rommelige namen, zoals `SERVER1`, `nieuwe-dc`, `Jan_laptop`, `Groep test` en `adm.piet`. Je werkt in een tekstverwerker of spreadsheet.

## Opdracht

1. Kies per soort object (server, werkplek, beveiligingsgroep, beheeraccount) welke onderdelen in de naam komen: locatie, functie, volgnummer.
2. Bepaal vaste afkortingen, het scheidingsteken en de maximale lengte. Houd rekening met de limiet van 15 tekens voor NetBIOS-computernamen.
3. Schrijf per type één regel op met een voorbeeld.
4. Pas de regels toe op alle namen uit de lijst en noteer waar een regel niet past.
5. Verbeter de regels op de punten waar ze botsen en leg uit waarom.

## Voorbeeldtabel

| Type | Opbouw | Voorbeeld |
|---|---|---|
| Server | locatie-functie-volgnummer | AMS-DC-01 |
| Werkplek | locatie-W-volgnummer | AMS-W-0142 |
| Beveiligingsgroep | GG-afdeling-recht | GG-Finance-Lezen |
| Beheeraccount | a-voorletter+achternaam | a-pjansen |

## Controle achteraf

- Elke regel past op 15 tekens of minder waar dat nodig is.
- Geen enkele naam bevat spaties of tekens die scripts breken.
- Twee collega's komen met dezelfde regels voor dezelfde nieuwe naam op hetzelfde resultaat uit.
- Je hebt vastgelegd wie nieuwe namen toekent en waar de lijst wordt bijgehouden.

---
id: oefenopdracht-gewogen-beslismatrix-leveranciers
title: Oefenopdracht: Leveranciers vergelijken met een gewogen beslismatrix
category: oefenopdrachten
subcategory: ontwerp
description: De student kiest criteria en wegingen, scoort drie aanbiedingen en onderbouwt de keuze.
kind: template
platform: Platformonafhankelijk
difficulty: beginner
tech: [Spreadsheet, Beslismatrix]
tags: [oefenopdracht, beslismatrix, leverancier, weging, offerte, keuze]
wp: [P2-K2-W1]
status: unverified
---

## Doel

Je leert een leverancierskeuze objectief te onderbouwen. Je vertaalt wensen naar criteria met een weging en rekent uit welke aanbieding het best past.

## Voorbereiding

Je krijgt drie offertes voor het beheer van een back-upoplossing. Per offerte staan prijs per jaar, hersteltijd bij een storing, ondersteuning en contractduur vermeld. Gebruik een spreadsheet.

## Opdracht

1. Kies vier tot zes criteria uit de offertes en de wensen van de klant.
2. Geef elk criterium een weging van 1 tot 5 en leg uit waarom.
3. Geef elke leverancier per criterium een score van 1 tot 5.
4. Bereken per criterium score maal weging en tel de uitkomsten op.
5. Controleer de gevoeligheid: pas één weging aan en kijk of de ranking verandert.
6. Schrijf een advies van maximaal tien regels.

## Voorbeeld

| Criterium | Weging | A | B | C |
|---|---|---|---|---|
| Prijs | 4 | 3 | 5 | 2 |
| Hersteltijd | 5 | 4 | 2 | 5 |
| Ondersteuning | 3 | 4 | 3 | 4 |
| Contractduur | 2 | 2 | 4 | 3 |
| Totaal | | 46 | 44 | 49 |

Voorbeeld voor A: 4x3 + 5x4 + 3x4 + 2x2 = 48. Controleer altijd je eigen optelling, ook in dit voorbeeld.

## Controle achteraf

- De wegingen volgen uit de wensen van de klant, niet uit je eigen voorkeur.
- De totalen kloppen wanneer je ze met de hand narekent.
- Je weet welk criterium de uitkomst het sterkst beïnvloedt.
- Het advies noemt ook een risico of nadeel van de gekozen leverancier.

---
id: oefenopdracht-moscow-prioritering
title: Oefenopdracht: Wensen van gebruikers prioriteren met de MoSCoW-methode
category: oefenopdrachten
subcategory: ontwerp
description: De student deelt een lijst wensen in als must, should, could en won't en onderbouwt de keuzes binnen een vast budget.
kind: template
platform: Platformonafhankelijk
difficulty: beginner
tech: [MoSCoW, Spreadsheet]
tags: [oefenopdracht, moscow, prioriteren, eisen, budget, wensen]
wp: [P2-K1-W1]
status: unverified
---

## Doel

Je leert te kiezen wat er in een project moet zitten en wat kan wachten. Je gebruikt MoSCoW om een wensenlijst om te zetten in een haalbaar pakket.

## Voorbereiding

Een kantoor van 40 medewerkers krijgt een nieuwe werkplekomgeving. Het budget is 30.000 euro. Je krijgt de wensen met een prijsindicatie:

| Wens | Kosten (euro) |
|---|---|
| Veilige aanmelding met meerstapsverificatie | 3.000 |
| Centrale back-up van bestanden | 6.000 |
| Nieuwe laptops voor alle medewerkers | 20.000 |
| Draadloos gastnetwerk | 2.500 |
| Dubbele monitoren voor iedereen | 8.000 |
| Zelfservicepagina voor wachtwoordherstel | 2.000 |

## Opdracht

1. Deel elke wens in als Must, Should, Could of Won't (this time).
2. Schrijf per wens in één zin waarom.
3. Tel de kosten van de Musts op en controleer dat ze binnen het budget blijven.
4. Voeg Shoulds en Coulds toe zolang het budget het toelaat en leg de volgorde uit.
5. Noteer wat in Won't valt en wanneer het opnieuw bekeken wordt.

## Controle achteraf

- De Musts samen blijven onder 30.000 euro.
- Elke wens heeft precies één categorie en een onderbouwing.
- Je kunt aan de klant uitleggen waarom een Won't geen afwijzing voor altijd is.
- Een collega die jouw indeling leest, begrijpt de keuzes zonder extra uitleg.

---
id: oefenopdracht-implementatieplanning-kritiek-pad
title: Oefenopdracht: Een implementatieplanning met afhankelijkheden en kritiek pad maken
category: oefenopdrachten
subcategory: ontwerp
description: De student zet de taken van een werkplekuitrol in een Gantt-planning en bepaalt welke taken geen vertraging mogen oplopen.
kind: template
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Gantt, Planning]
tags: [oefenopdracht, planning, gantt, kritiek pad, afhankelijkheden, uitrol]
wp: [P2-K2-W2]
status: unverified
---

## Doel

Je leert een uitrol zo te plannen dat je weet welke taken de einddatum bepalen. Je zet taken, duur en afhankelijkheden in een Gantt-planning en zoekt het kritieke pad.

## Voorbereiding

Je hebt een spreadsheet of planningsprogramma. De taken van de uitrol:

| Taak | Omschrijving | Duur (werkdagen) | Na |
|---|---|---|---|
| A | Bestaande werkplekken inventariseren | 2 | |
| B | Nieuw image maken en testen | 3 | A |
| C | Pilotgroep van vijf gebruikers | 2 | B |
| D | Netwerkpoorten en wifi controleren | 1 | A |
| E | Licenties regelen | 2 | A |
| F | Uitrol afdeling 1 | 3 | C, D, E |
| G | Uitrol afdeling 2 | 2 | C, D, E |
| H | Evaluatie en overdracht | 1 | F, G |

## Opdracht

1. Zet alle taken in een Gantt-planning met start, einde en afhankelijkheid.
2. Bereken per taak de vroegste start en het vroegste einde.
3. Bepaal de totale doorlooptijd.
4. Zoek de taken zonder speling: dat zijn de taken op het kritieke pad.
5. Bereken hoeveel dagen D, E en G mogen uitlopen zonder dat de einddatum verschuift.
6. Beschrijf wat er gebeurt als de pilot (C) twee dagen uitloopt.

## Controle achteraf

- De doorlooptijd is 11 werkdagen en het kritieke pad is A, B, C, F, H.
- De speling is 4 dagen voor D, 3 dagen voor E en 1 dag voor G.
- Een uitloop van twee dagen bij C verschuift de einddatum met twee dagen.
- Je kunt uitleggen waarom taken met speling toch bewaakt moeten worden.

---
id: oefenopdracht-certbot-certificaat-verlenging
title: Oefenopdracht: Een Let's Encrypt-certificaat aanvragen met certbot en de automatische verlenging testen
category: oefenopdrachten
subcategory: applicaties-databases
description: De student koppelt een certificaat aan een webserver en controleert de verlenging met certbot renew --dry-run.
kind: template
platform: Ubuntu of Debian met Nginx
difficulty: gemiddeld
tech: [certbot, Nginx, Let's Encrypt]
tags: [oefenopdracht, certbot, letsencrypt, tls, verlenging, nginx]
wp: [B1-K1-W2]
status: general
source: Certbot | https://certbot.eff.org/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Je leert een gratis certificaat aanvragen, aan een webserver koppelen en aantonen dat de verlenging zonder handwerk werkt.

## Voorbereiding

- Een Linux-VM met Nginx en poort 80 en 443 bereikbaar vanaf internet.
- Een domeinnaam die naar het publieke IP-adres van de VM wijst. Een naam alleen in je eigen netwerk werkt niet.
- Gebruik bij het oefenen de testomgeving van Let's Encrypt, zodat je geen limieten raakt.

## Opdracht

1. Installeer certbot met de Nginx-plug-in.
2. Vraag een certificaat aan met de optie `--staging` voor het domein.
3. Bekijk welke certificaten er staan en wanneer ze verlopen.
4. Controleer of een timer of cronregel de verlenging uitvoert.
5. Test de verlenging zonder echte wijziging.
6. Vraag daarna, als de docent dat toestaat, een echt certificaat aan en open de site in een browser.

## Voorbeeldcommando's

```bash change
sudo apt install certbot python3-certbot-nginx
sudo certbot --nginx --staging -d web.voorbeeld.nl
```

```bash safe
sudo certbot certificates
systemctl list-timers | grep certbot
sudo certbot renew --dry-run
```

Een testcertificaat uit de staging-omgeving wordt door browsers niet vertrouwd. Dat is bij deze stap juist de bedoeling.

## Controle achteraf

- `certbot certificates` toont het domein, de vervaldatum en het pad van het certificaat.
- `certbot renew --dry-run` meldt dat alle simulaties zijn geslaagd.
- Er staat een timer of cronregel die certbot periodiek draait.
- Je kunt uitleggen waarom poort 80 bereikbaar moet blijven voor de verlenging.

---
id: oefenopdracht-haproxy-twee-webservers
title: Oefenopdracht: Verkeer verdelen over twee webservers met HAProxy
category: oefenopdrachten
subcategory: applicaties-databases
description: De student configureert round robin met healthchecks en toont aan dat verkeer doorloopt als één webserver stopt.
kind: template
platform: Linux met HAProxy
difficulty: gemiddeld
tech: [HAProxy, Nginx, curl]
tags: [oefenopdracht, haproxy, loadbalancer, round robin, healthcheck, webserver]
wp: [B1-K1-W2]
status: general
source: HAProxy | https://www.haproxy.org/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Je leert een loadbalancer inrichten die verkeer verdeelt en een uitgevallen server automatisch overslaat.

## Voorbereiding

Je hebt drie Linux-VM's: een met HAProxy (`lb01`) en twee met Nginx (`web1` met 10.0.0.11 en `web2` met 10.0.0.12). Laat elke webserver een pagina tonen met zijn eigen naam, zodat je de verdeling kunt zien.

## Opdracht

1. Zet op elke webserver een eigen `index.html` met alleen de servernaam.
2. Voeg aan `/etc/haproxy/haproxy.cfg` een frontend en backend toe.
3. Controleer de syntaxis en laad de configuratie opnieuw in.
4. Haal tien keer de pagina op en tel hoe vaak elke server antwoordt.
5. Stop Nginx op `web1` en wacht enkele seconden.
6. Haal opnieuw tien keer de pagina op en noteer het resultaat.

## Voorbeeldconfiguratie

```text change
frontend voorkant
    bind *:80
    mode http
    default_backend webfarm

backend webfarm
    mode http
    balance roundrobin
    option httpchk GET /
    server web1 10.0.0.11:80 check
    server web2 10.0.0.12:80 check
```

```bash safe
sudo haproxy -c -f /etc/haproxy/haproxy.cfg
for i in $(seq 1 10); do curl -s http://lb01/; done
```

```bash change
sudo systemctl reload haproxy
ssh web1 sudo systemctl stop nginx
```

## Controle achteraf

- Voor de storing komen de antwoorden afwisselend van `web1` en `web2`.
- Na het stoppen van `web1` komt elk antwoord van `web2` en zijn er geen foutmeldingen.
- Na het starten van Nginx op `web1` doet die server na enkele seconden weer mee.
- Je kunt uitleggen wat er gebeurt als de loadbalancer zelf uitvalt.

---
id: oefenopdracht-http-beveiligingsheaders-toevoegen
title: Oefenopdracht: Ontbrekende HTTP-beveiligingsheaders opsporen en toevoegen aan een webserver
category: oefenopdrachten
subcategory: applicaties-databases
description: De student controleert headers zoals HSTS, X-Content-Type-Options en Content-Security-Policy, voegt ze toe en test het resultaat.
kind: template
platform: Linux met Nginx
difficulty: gemiddeld
tech: [Nginx, curl, HTTP-headers]
tags: [oefenopdracht, headers, hsts, csp, nginx, beveiliging]
wp: [B1-K1-W2]
status: general
source: Nginx | https://nginx.org/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Je leert te controleren welke beveiligingsheaders een webserver meestuurt, de ontbrekende toe te voegen en te testen dat de site nog werkt.

## Voorbereiding

Je hebt een Nginx-server met HTTPS en een testsite. Werk eerst in een testomgeving, want een te strenge Content-Security-Policy kan scripts en afbeeldingen blokkeren en HSTS blijft in de browser onthouden.

## Opdracht

1. Bekijk de huidige headers en noteer welke ontbreken.
2. Voeg in het serverblok van de site de headers toe.
3. Controleer de syntaxis en laad Nginx opnieuw in.
4. Haal de headers opnieuw op en vergelijk met je eerste lijst.
5. Open de site in een browser en kijk in de ontwikkelaarsconsole of er iets geblokkeerd wordt.

## Voorbeeldcommando's

```bash safe
curl -sI https://web.voorbeeld.nl | grep -iE "strict-transport|x-content-type|content-security"
```

```text change
add_header Strict-Transport-Security "max-age=31536000" always;
add_header X-Content-Type-Options "nosniff" always;
add_header Content-Security-Policy "default-src 'self'" always;
```

```bash change
sudo nginx -t
sudo systemctl reload nginx
```

Begin met een korte `max-age` bij HSTS, bijvoorbeeld 300 seconden, en verhoog die pas als alles werkt.

## Controle achteraf

- `curl -sI` toont alle drie de headers in het antwoord.
- `nginx -t` meldt dat de syntaxis in orde is.
- De site laadt zonder meldingen in de browserconsole over geblokkeerde bronnen.
- Je kunt voor elke header in een zin zeggen welk risico hij beperkt.

---
id: oefenopdracht-uptime-kuma-monitoring
title: Oefenopdracht: Websites en diensten bewaken met Uptime Kuma en een melding instellen
category: oefenopdrachten
subcategory: applicaties-databases
description: De student installeert Uptime Kuma in een container, voegt HTTP-, ping- en poortcontroles toe en test de melding bij uitval.
kind: template
platform: Linux met Docker Engine
difficulty: beginner
tech: [Uptime Kuma, Docker]
tags: [oefenopdracht, monitoring, uptime kuma, docker, melding, beschikbaarheid]
wp: [B1-K3-W1]
status: general
source: Uptime Kuma | https://github.com/louislam/uptime-kuma | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Je leert beschikbaarheid bewaken met een eenvoudig hulpmiddel en aantonen dat je een melding krijgt zodra een dienst wegvalt.

## Voorbereiding

Je hebt een Linux-VM met Docker Engine en een webserver in je oefennetwerk die je mag stoppen. Poort 3001 op de VM moet vrij zijn.

## Opdracht

1. Start Uptime Kuma in een container met een volume voor de gegevens.
2. Open de webinterface op poort 3001 en maak het beheeraccount aan.
3. Voeg een HTTP-controle toe voor de testwebsite.
4. Voeg een ping-controle toe voor de server en een poortcontrole voor poort 22.
5. Stel een melding in, bijvoorbeeld per e-mail via een testmailbox, en koppel die aan de controles.
6. Stop de webserver, wacht tot de controle rood wordt en noteer of de melding binnenkomt.
7. Start de webserver weer en controleer dat je een herstelmelding krijgt.

## Voorbeeldcommando's

```bash change
docker run -d --name uptime-kuma --restart=always -p 3001:3001 -v uptime-kuma:/app/data louislam/uptime-kuma:1
```

```bash safe
docker ps --filter name=uptime-kuma
curl -I http://localhost:3001
```

## Opruimen

Het volume bevat de monitoringgegevens. Verwijder het alleen als je alles wilt wissen.

```bash danger
docker rm -f uptime-kuma
docker volume rm uptime-kuma
```

## Controle achteraf

- De container draait en de webinterface is bereikbaar op poort 3001.
- Alle drie de controles staan op groen voor de storing.
- Bij het stoppen van de webserver ontvang je een melding, bij het starten een herstelmelding.
- Je kunt uitleggen waarom Uptime Kuma niet op de bewaakte server zelf hoort te draaien.
