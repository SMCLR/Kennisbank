---
id: netwerktekening-fysiek-logisch-maken
title: Een goede netwerktekening maken: fysiek en logisch
category: netwerken
subcategory: Documentatie
description: Legt uit welke informatie in een fysieke en een logische netwerktekening hoort, welke afspraken over symbolen en lagen de tekening leesbaar houden en hoe je de tekening actueel houdt.
kind: procedure
platform: Platformonafhankelijk
difficulty: beginner
tech: [Netwerken, Documentatie]
tags: [netwerktekening, fysieke-tekening, logische-tekening, draw-io, visio, symbolen, documentatie, lagen, topologie]
wp: [B1-K2-W2, P2-K1-W1]
status: general
source: draw.io | https://www.drawio.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een tekening waarmee een collega bij een storing in één oogopslag ziet hoe het netwerk in elkaar zit.

## Twee soorten tekeningen

| | Fysieke tekening | Logische tekening |
| --- | --- | --- |
| Toont | Kasten, apparaten, poorten, kabels | VLAN's, subnetten, routering, firewallzones |
| Vraag die hij beantwoordt | Waar zit het en hoe is het aangesloten? | Hoe loopt het verkeer? |
| Details | Poortnummers, kabeltype, locatie | Subnetten, gateways, routeringsprotocollen, VPN's |

Combineer niet alles in één tekening: dan wordt hij onleesbaar.

## Wat er minimaal op hoort

**Fysiek:** locatie per apparaat (gebouw, kast), hostnaam, model, uplinkpoorten aan beide kanten, snelheid en medium (koper, glas, DAC), redundante verbindingen, internetaansluitingen met provider.

**Logisch:** VLAN-nummers en namen, subnetten, gateways (inclusief HSRP/VRRP-adressen), firewallzones en waar ze worden gerouteerd, VPN-tunnels, WAN-verbindingen, belangrijke servers (DNS, DHCP, RADIUS).

## Afspraken

- Vaste symbolen en kleuren (bijvoorbeeld rood voor internet, blauw voor intern), met een legenda.
- Informatie van boven (internet) naar beneden (gebruikers).
- Een titelblok met versie, datum en auteur.
- Gebruik lagen in de tekensoftware (bijvoorbeeld draw.io of Visio) om details aan of uit te zetten.

## Actueel houden

- Werk de tekening bij als onderdeel van elke change.
- Bewaar het bronbestand (niet alleen een PDF) in versiebeheer of op een vaste plek.

## Controle achteraf

- Laat een collega aan de hand van alleen de tekening het pad van een werkplek naar internet beschrijven.
---
id: sjabloon-aansluitpunten-plattegrond
title: Sjabloon: overzicht van aansluitpunten per ruimte
category: netwerken
subcategory: Documentatie
description: Een invulbaar sjabloon om per ruimte de wandcontactdozen, patchpaneelpoorten, switchpoorten, VLAN's en aangesloten apparaten vast te leggen, als aanvulling op een plattegrond.
kind: template
platform: Platformonafhankelijk
difficulty: beginner
tech: [Netwerken, Bekabeling, Documentatie]
tags: [aansluitpunten, wandcontactdoos, plattegrond, patchpaneel, switchpoort, sjabloon, documentatie, kabelregistratie, ruimte]
wp: [B1-K1-W3, B1-K2-W2]
status: general
source: TIA-606 | https://tiaonline.org/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Bij een verhuizing, verbouwing of storing direct weten welk aansluitpunt waar op aangesloten is.

## Nummering (voorbeeld)

`[verdieping].[ruimte]-[nummer]`, bijvoorbeeld `2.14-03`: verdieping 2, ruimte 14, derde aansluitpunt. Hetzelfde nummer staat op de wandcontactdoos, het patchpaneel en in de beschrijving van de switchpoort.

## Sjabloon

```text
LOCATIE: Hoofdkantoor, verdieping 2
Plattegrond: [verwijzing naar tekening met de aansluitpunten]
Bijgewerkt: [datum] door [naam]

| Punt    | Ruimte        | Patchpaneel | Switch / poort      | VLAN | Apparaat / gebruik       | PoE | Opmerking      |
|---------|---------------|-------------|---------------------|------|--------------------------|-----|----------------|
| 2.14-01 | Kantoor 2.14  | V2-A-17     | sw-v2-01 Gi1/0/17   | 20   | Werkplek                 | nee |                |
| 2.14-02 | Kantoor 2.14  | V2-A-18     | sw-v2-01 Gi1/0/18   | 40   | IP-telefoon + pc         | ja  | voice + data   |
| 2.14-03 | Kantoor 2.14  | V2-A-19     | niet gepatcht       | -    | Reserve                  | -   |                |
| 2.20-01 | Gang plafond  | V2-B-01     | sw-v2-01 Gi1/0/37   | 10   | Access point AP-V2-01    | ja  | 802.3at        |
| 2.30-01 | Vergaderzaal  | V2-B-05     | sw-v2-01 Gi1/0/41   | 20   | Vergaderscherm           | nee | 802.1X MAB     |
```

## Afspraken

- Niet-gepatchte punten ook opnemen, zodat je ziet wat beschikbaar is.
- Bij elke wijziging aan de patchkast deze lijst bijwerken.
- Houd de lijst gelijk met de poortbeschrijvingen op de switch (een script kan ze vergelijken).

## Controle achteraf

- Kies drie willekeurige punten en controleer of de lijst, de labels en de switchconfiguratie overeenkomen.
---
id: netwerkkast-fysieke-beveiliging
title: Fysieke beveiliging van netwerkkasten en patchruimtes
category: netwerken
subcategory: Fysieke infrastructuur
description: Geeft maatregelen om netwerkkasten en patchruimtes te beschermen tegen ongeautoriseerde toegang, sabotage en ongelukken, van sloten en registratie tot consolepoorten en uitgeschakelde ongebruikte poorten.
kind: reference
platform: Platformonafhankelijk
difficulty: beginner
tech: [Netwerken, Fysieke infrastructuur, Beveiliging]
tags: [netwerkkast, fysieke-beveiliging, slot, toegangsregistratie, consolepoort, ongebruikte-poorten, patchruimte, sabotage, zegels]
wp: [B1-K2-W2, B1-K3-W1]
status: general
source: NCSC | https://www.ncsc.nl/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Voorkomen dat iemand via fysieke toegang het netwerk kan afluisteren, verstoren of binnendringen.

## Risico's

- Een apparaat ertussen plaatsen dat verkeer meeleest of een achterdeur opent.
- Kabels lostrekken of ompatchen (opzettelijk of per ongeluk).
- Via de consolepoort het wachtwoord van een switch omzeilen (wachtwoordherstel).
- Diefstal van apparatuur met configuratie en sleutels.

## Maatregelen

| Maatregel | Uitwerking |
| --- | --- |
| Afgesloten ruimte of kast | Niet in een gang of kantine zonder slot |
| Sleutelbeheer | Lijst met sleutelhouders, sleutels niet in de kast laten hangen |
| Registratie | Wie, wanneer en waarom; bij elektronische sloten automatisch |
| Camera of deursensor | Vooral bij centrale ruimtes |
| Ongebruikte poorten uit | Switchpoorten zonder aansluiting uitgeschakeld |
| Wachtwoordherstel beperken | Op sommige platformen kan wachtwoordherstel via de console worden uitgeschakeld (`no service password-recovery` op Cisco); weeg dat af tegen eigen herstelmogelijkheden |
| Zegels | Op kasten of apparaten om ongeoorloofde opening zichtbaar te maken |

## Openbare ruimtes

Wandcontactdozen in openbare ruimtes (wachtruimte, vergaderzaal voor externen) alleen activeren met 802.1X of in een gastsegment.

## Controle achteraf

- Loop alle netwerkkasten langs: zijn ze dicht, weet je wie een sleutel heeft, en zijn ongebruikte poorten uitgeschakeld?
---
id: ethernet-100-meter-kanaal-uitleg
title: De 100-meterregel van koperen Ethernet: kanaal, permanente link en oplossingen
category: netwerken
subcategory: Bekabeling en Ethernet
description: Legt uit waar de maximale lengte van 100 meter voor koperen Ethernet vandaan komt, hoe die is verdeeld over vaste bekabeling en patchkabels, wat er gebeurt als je eroverheen gaat en welke oplossingen er zijn.
kind: concept
platform: Platformonafhankelijk
difficulty: beginner
tech: [Netwerken, Bekabeling, Ethernet]
tags: [100-meter, kanaal, permanente-link, patchkabel, kabellengte, verzwakking, glasvezel, poe-extender, bekabeling]
wp: [B1-K1-W3, P2-K1-W1]
status: general
source: TIA-568 | https://tiaonline.org/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Weten hoe ver een koperen netwerkkabel mag zijn en wat je doet als een apparaat verder weg staat.

## De opbouw

| Deel | Maximum |
| --- | --- |
| Permanente link (vaste kabel van patchpaneel tot wandcontactdoos) | 90 m |
| Patchkabels samen (in de kast en bij de werkplek) | 10 m |
| **Kanaal totaal** | **100 m** |

## Waarom 100 meter

- **Verzwakking:** het signaal wordt over de lengte zwakker en vervormd.
- **Timing:** de standaarden en de signaalverwerking van netwerkkaarten zijn op deze lengte ontworpen.
- **PoE:** over langere kabels gaat meer vermogen verloren aan warmte.

## Wat er gebeurt als het langer is

Het kan een tijd werken, maar met risico op: terugvallen naar een lagere snelheid, CRC-fouten, links die wegvallen, en problemen die pas optreden bij warmte of meer belasting. Een installatie met te lange kabels voldoet niet aan de norm en wordt niet gecertificeerd.

## Oplossingen

| Oplossing | Wanneer |
| --- | --- |
| Glasvezel | Langere afstanden of tussen gebouwen |
| Extra switch onderweg | In een tussenliggende ruimte met stroom |
| PoE-extender | Een of enkele PoE-apparaten (camera, access point) iets verder weg |
| Draadloze brug | Buiten of tussen gebouwen zonder kabelroute |

## Controle achteraf

- Laat bij twijfel de lengte meten met een kabeltester (die de lengte via de signaalreflectie bepaalt).
---
id: thuisnetwerk-thuiswerker-advies
title: Advies voor het thuisnetwerk van een thuiswerker
category: netwerken
subcategory: Thuis en klein kantoor
description: Een overzicht van netwerkadviezen voor thuiswerkers, van de plek van de router en wifi-instellingen tot een apart netwerk voor slimme apparaten, bekabeld werken en wat de werkgever wel en niet kan regelen.
kind: reference
platform: Platformonafhankelijk
difficulty: beginner
tech: [Netwerken, Wi-Fi, Thuiswerken]
tags: [thuiswerken, thuisnetwerk, wifi-advies, routerplaatsing, gastnetwerk, iot, firmware, bekabeld, vpn]
wp: [B1-K1-W1, B1-K2-W2]
status: general
source: NCSC | https://www.ncsc.nl/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Thuiswerkers helpen aan een stabiele en veilige verbinding, en weten welke adviezen je als servicedesk kunt geven.

## Stabiliteit

- **Plaats van de router of het access point:** centraal, hoog, niet in een kast of achter de tv.
- **Bekabeld werken** waar dat kan, zeker voor videovergaderen.
- **Mesh of extra access point** bij een groot huis of dikke muren; liefst met een kabel tussen de onderdelen.
- **5 GHz** (of 6 GHz) gebruiken in plaats van 2,4 GHz als het signaal goed genoeg is.

## Veiligheid

| Advies | Reden |
| --- | --- |
| Beheerwachtwoord van de router wijzigen | Standaardwachtwoorden zijn bekend |
| WPA2 of WPA3 met een sterk wachtwoord | Geen buren of voorbijgangers op het netwerk |
| Firmware van de router bijwerken (of automatische updates aan) | Bekende kwetsbaarheden dichten |
| Slimme apparaten (tv, camera, speakers) op het gastnetwerk | Gescheiden van de werklaptop |
| UPnP en externe beheertoegang uit, tenzij nodig | Minder onbedoelde openingen naar buiten |

## Wat de werkgever regelt

- Een beheerde laptop met versleuteling, firewall en updates.
- VPN of ZTNA voor toegang tot interne systemen.
- Duidelijke afspraken over gebruik van privé-apparatuur.

Het thuisnetwerk zelf beheert de werkgever meestal niet. Ga er dus van uit dat het onbetrouwbaar kan zijn, en richt de beveiliging op de laptop en de toegang in.

## Controle achteraf

- De thuiswerker heeft bij een videogesprek stabiel beeld, en de werklaptop staat niet in hetzelfde netwerk als slimme apparaten.
---
id: opleveringstest-nieuw-netwerk-checklist
title: Checklist: opleveringstest van een nieuw of vernieuwd netwerk
category: netwerken
subcategory: Change en incident
description: Een checklist om een nieuw opgeleverd netwerk systematisch te testen op bekabeling, apparatuur, redundantie, diensten, beveiliging, monitoring en documentatie voordat het in gebruik wordt genomen.
kind: template
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Netwerken, Projectbeheer, Documentatie]
tags: [opleveringstest, acceptatietest, checklist, failovertest, documentatie, monitoring, beveiliging, oplevering, netwerkproject]
wp: [B1-K1-W3, B1-K2-W2, P2-K2-W2]
status: general
source: ITIL | https://www.axelos.com/certifications/itil-service-management | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Aantonen dat een netwerk werkt zoals ontworpen, voordat gebruikers ervan afhankelijk worden.

## Checklist

**Bekabeling**

- [ ] Certificeringsrapport van de koperbekabeling aanwezig en zonder fouten
- [ ] Glasvezelmetingen (demping) binnen de grenzen
- [ ] Labels op kabels, patchpanelen en wandcontactdozen

**Apparatuur**

- [ ] Juiste firmwareversie op alle apparaten
- [ ] Hostnamen, tijd (NTP) en syslog ingesteld
- [ ] Configuratieback-up gemaakt en teruggevonden

**Functies**

- [ ] Elk VLAN: client krijgt adres, gateway en DNS bereikbaar
- [ ] Routering tussen VLAN's volgens de toegangsmatrix (toegestaan én geweigerd getest)
- [ ] Internet, VPN en externe diensten werken
- [ ] Wifi: dekking volgens de survey, roaming, gastnetwerk geïsoleerd
- [ ] Telefonie: gesprekken in beide richtingen, QoS-markering zichtbaar

**Redundantie (in een onderhoudsvenster)**

- [ ] Uitval van een uplink: verkeer gaat verder via de andere
- [ ] Uitval van een kernswitch of firewall-lid: omschakeltijd gemeten
- [ ] Uitval van de primaire internetverbinding: failover werkt

**Beveiliging**

- [ ] Beheer alleen vanaf het beheer-VLAN/jumphost
- [ ] Ongebruikte poorten uit, port security of 802.1X actief
- [ ] Standaardwachtwoorden gewijzigd

**Monitoring en documentatie**

- [ ] Alle apparaten in de monitoring, meldingen getest
- [ ] Netwerktekeningen, IP-plan en overdrachtsdocument actueel

## Afronden

Leg per punt het resultaat vast. Openstaande punten krijgen een eigenaar en een datum; spreek af welke punten de oplevering blokkeren.

## Controle achteraf

- Alle blokkerende punten zijn afgevinkt en het testverslag is door opdrachtgever en uitvoerder ondertekend.
