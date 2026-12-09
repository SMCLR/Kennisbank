---
id: wireshark-scenario-tcp-zero-window
title: "Wireshark-scenario: transfer stokt door TCP Zero Window"
category: netwerken
subcategory: Analyse en monitoring
description: Een uitgewerkt analysescenario waarin een bestandsoverdracht steeds stilvalt, en Wireshark laat zien dat de ontvanger een zero window adverteert omdat hij de gegevens niet snel genoeg verwerkt.
kind: troubleshooting
platform: Wireshark
difficulty: gevorderd
tech: [Netwerken, Wireshark, TCP]
tags: [wireshark, zero-window, tcp-window, window-full, ontvanger-traag, flow-control, analyse, scenario, prestaties]
wp: [B1-K2-W1, P2-K2-W2]
status: general
source: Wireshark-documentatie | https://www.wireshark.org/docs/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Leren herkennen wanneer niet het netwerk, maar de ontvangende computer de vertraging veroorzaakt.

## Situatie

Een export van een applicatieserver naar een rapportageserver duurt veel langer dan verwacht. De lijn tussen de servers is nauwelijks belast.

## Stap 1: filteren op problemen

```text
tcp.analysis.flags
```

Wireshark toont regels met **TCP ZeroWindow**, **TCP Window Full** en **TCP ZeroWindowProbe**.

## Stap 2: wie adverteert het venster?

```text
tcp.window_size == 0
```

De bron van deze pakketten is de **ontvanger** (de rapportageserver). Die vertelt de zender: "mijn buffer is vol, stop even".

## Stap 3: de grafiek

Kies **Statistics > TCP Stream Graphs > Window Scaling** voor de stroom. Het venster van de ontvanger zakt steeds naar nul en loopt pas na een tijd weer op. De zender wacht dus op de ontvanger.

## Conclusie en oorzaken

Het netwerk is niet de beperking. De ontvangende toepassing leest de gegevens niet snel genoeg uit de buffer. Mogelijke oorzaken:

- Trage schijf of volle opslag op de ontvanger.
- Antivirus die elk binnenkomend bestand scant.
- De toepassing verwerkt de gegevens per regel en schrijft synchroon weg.
- Onvoldoende CPU of geheugen.

## Vervolg

Onderzoek op de ontvanger de schijf-, CPU- en geheugenbelasting tijdens de overdracht.

## Controle achteraf

- Na de maatregel komen in een nieuwe capture geen ZeroWindow-meldingen meer voor en is de doorvoer gestegen.
---
id: wireshark-scenario-dns-geen-antwoord
title: "Wireshark-scenario: DNS-vragen zonder antwoord en vertraagde verbindingen"
category: netwerken
subcategory: Analyse en monitoring
description: Een uitgewerkt analysescenario waarin verbindingen pas na seconden beginnen, en Wireshark laat zien dat de eerste DNS-server niet antwoordt en de client pas na een time-out de tweede server probeert.
kind: troubleshooting
platform: Wireshark
difficulty: gemiddeld
tech: [Netwerken, Wireshark, DNS]
tags: [wireshark, dns, time-out, dns-response-time, dns-server, retransmissie, scenario, analyse, vertraging]
wp: [B1-K2-W1, P2-K2-W2]
status: general
source: Wireshark-documentatie | https://www.wireshark.org/docs/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Met een capture aantonen dat DNS de oorzaak is van trage verbindingen.

## Situatie

Gebruikers melden dat websites en interne toepassingen "eerst even nadenken" voordat ze laden.

## Stap 1: DNS bekijken

```text
dns
```

Zet een kolom op `dns.time` (de tijd tussen vraag en antwoord). Bij normale vragen is die enkele milliseconden.

## Stap 2: vragen zonder antwoord

```text
dns.flags.response == 0 && !dns.response_in
```

Dit toont vragen waarvoor geen antwoord is gezien. Ze gaan allemaal naar **10.0.0.10**.

## Stap 3: wat de client daarna doet

Na ongeveer een seconde stuurt de client dezelfde vraag naar **10.0.0.11**, die direct antwoordt. Daarna pas start de TCP-verbinding naar de website.

| Tijd | Gebeurtenis |
| --- | --- |
| 0,000 | Vraag naar 10.0.0.10 |
| 1,000 | Geen antwoord, vraag naar 10.0.0.11 |
| 1,004 | Antwoord van 10.0.0.11 |
| 1,010 | TCP SYN naar de website |

## Conclusie

De primaire DNS-server antwoordt niet. Elke nieuwe naam kost daardoor een seconde extra.

## Vervolg

- Controleer de DNS-dienst op 10.0.0.10 en de firewall ertussen.
- Haal de server tijdelijk uit de DHCP-instellingen tot hij weer werkt.

## Controle achteraf

- In een nieuwe capture antwoordt de eerste DNS-server binnen enkele milliseconden, en `dns.time` toont geen uitschieters meer.
---
id: wireshark-scenario-tcp-retransmissies
title: "Wireshark-scenario: veel TCP-retransmissies en dubbele ACK's"
category: netwerken
subcategory: Analyse en monitoring
description: Een uitgewerkt analysescenario waarin een trage verbinding veel retransmissies en dubbele ACK's toont, met de stappen om te bepalen waar het pakketverlies ontstaat.
kind: troubleshooting
platform: Wireshark
difficulty: gevorderd
tech: [Netwerken, Wireshark, TCP]
tags: [wireshark, retransmissie, dup-ack, fast-retransmission, pakketverlies, capturepunt, scenario, analyse, prestaties]
wp: [B1-K2-W1, P2-K2-W2]
status: general
source: Wireshark-documentatie | https://www.wireshark.org/docs/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Pakketverlies in een capture herkennen en de plek bepalen waar het optreedt.

## Situatie

Downloads van een server in het datacenter naar een vestiging zijn traag en wisselend.

## Stap 1: hoeveel problemen?

**Analyze > Expert Information** toont een samenvatting. Veel meldingen *Retransmission*, *Fast Retransmission* en *Duplicate ACK* wijzen op pakketverlies.

```text
tcp.analysis.retransmission || tcp.analysis.duplicate_ack
```

## Stap 2: patroon begrijpen

- **Dubbele ACK's** van de ontvanger: "ik mis een pakket, ik bevestig steeds hetzelfde punt".
- Na drie dubbele ACK's stuurt de zender het ontbrekende pakket opnieuw (**fast retransmission**).
- Komt een bevestiging helemaal niet, dan volgt na een time-out een gewone retransmissie. Dat kost meer tijd.

## Stap 3: waar ontstaat het verlies?

Eén capture laat zien **dat** er verlies is, niet **waar**. Leg daarom tegelijk vast op twee punten, bijvoorbeeld bij de server en bij de vestiging:

| Pakket bij server verstuurd | Pakket bij vestiging ontvangen | Conclusie |
| --- | --- | --- |
| Ja | Nee | Verlies onderweg (WAN, firewall, switch) |
| Nee (opnieuw verstuurd zonder reden) | - | Probleem aan serverkant |

## Stap 4: segment vinden

Vergelijk de interfacetellers (drops, CRC) op de apparaten tussen beide punten en meet met `mtr`.

## Controle achteraf

- Na de oplossing toont Expert Information nauwelijks nog retransmissies, en de doorvoer is stabiel.
---
id: wireshark-scenario-dhcp-nak-geen-adres
title: "Wireshark-scenario: client krijgt een DHCP NAK"
category: netwerken
subcategory: Analyse en monitoring
description: Een uitgewerkt analysescenario waarin een laptop na verplaatsing geen adres krijgt, en Wireshark laat zien dat de DHCP-server het oude adres weigert met een NAK, gevolgd door een nieuwe uitwisseling.
kind: troubleshooting
platform: Wireshark
difficulty: gemiddeld
tech: [Netwerken, Wireshark, DHCP]
tags: [wireshark, dhcp, nak, dhcp-request, dora, verkeerd-subnet, rogue-dhcp, scenario, analyse]
wp: [B1-K2-W1, P2-K2-W2]
status: general
source: IETF RFC 2131 | https://datatracker.ietf.org/doc/html/rfc2131 | unverified | niet live gecontroleerd (2026-12)
---

## Doel

DHCP-berichten in een capture lezen en een NAK verklaren.

## Situatie

Een medewerker verhuist met de laptop naar een andere verdieping (ander VLAN). De laptop krijgt eerst geen verbinding, na een tijd wel.

## Stap 1: filter

```text
dhcp
```

Zet kolommen op `dhcp.option.dhcp` (berichttype) en `dhcp.option.requested_ip_address`.

## Stap 2: wat er gebeurt

| Bericht | Van | Inhoud |
| --- | --- | --- |
| DHCP Request | Laptop | Vraagt het oude adres uit het vorige VLAN terug |
| DHCP NAK | Server | "Dat adres hoort niet in dit subnet" |
| DHCP Discover | Laptop | Begint opnieuw |
| DHCP Offer | Server | Nieuw adres uit het juiste subnet |
| DHCP Request / ACK | | Adres toegekend |

Dit is **normaal** gedrag: de NAK zorgt ervoor dat de laptop snel een passend adres krijgt.

## Wanneer is een NAK een probleem?

- NAK's van een **onbekende** server: mogelijk een tweede (rogue) DHCP-server. Controleer het veld *DHCP Server Identifier*.
- NAK's terwijl de laptop niet is verplaatst: de relay stuurt het verzoek naar de verkeerde scope, of er zijn overlappende scopes op meerdere servers.
- Geen NAK en geen ACK, alleen herhaalde Requests: de server antwoordt niet (relay, firewall).

## Controle achteraf

- Elke DHCP-uitwisseling eindigt met een ACK van een bekende server, met een adres uit de juiste scope.
---
id: wireshark-scenario-trage-serverrespons
title: "Wireshark-scenario: snel netwerk, trage server (hoge responstijd)"
category: netwerken
subcategory: Analyse en monitoring
description: Een uitgewerkt analysescenario waarin een webtoepassing traag is, en Wireshark met de tijd tussen verzoek en eerste antwoord aantoont dat de server, niet het netwerk, de vertraging veroorzaakt.
kind: troubleshooting
platform: Wireshark
difficulty: gemiddeld
tech: [Netwerken, Wireshark, HTTP, TCP]
tags: [wireshark, responstijd, time-to-first-byte, http-time, tcp-handshake, server-traag, scenario, analyse, netwerk-of-applicatie]
wp: [B1-K2-W1, P2-K2-W2]
status: general
source: Wireshark-documentatie | https://www.wireshark.org/docs/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Met meetgegevens de vraag beantwoorden: "ligt het aan het netwerk of aan de applicatie?"

## Situatie

Een interne webtoepassing is traag. Het applicatieteam denkt dat het netwerk de oorzaak is.

## Stap 1: netwerkvertraging meten

De TCP-handshake laat zien hoe snel het netwerk is:

```text
tcp.flags.syn == 1
```

De tijd tussen **SYN** en **SYN-ACK** is de netwerkvertraging heen en terug. Hier: 1 ms.

## Stap 2: responstijd van de server

Voor onversleuteld HTTP toont Wireshark de responstijd direct:

```text
http.time > 1
```

Bij HTTPS is de inhoud versleuteld. Kijk dan naar de tijd tussen het laatste pakket van het verzoek van de client en het eerste datapakket van de server. Een snelle ACK van de server direct na het verzoek, gevolgd door een lange stilte voordat de data komt, betekent: de server heeft het verzoek ontvangen maar is bezig.

## Stap 3: resultaat

| Meting | Waarde |
| --- | --- |
| Netwerkvertraging (SYN tot SYN-ACK) | 1 ms |
| Tijd tot eerste antwoordbyte | 4,2 s |
| Overdracht van het antwoord | 30 ms |

## Conclusie

Vrijwel alle tijd zit in de verwerking op de server: database, applicatiecode of een externe koppeling. Het netwerk is niet de oorzaak.

## Vervolg

Het applicatieteam onderzoekt de serverkant (logs, databasequery's, afhankelijkheden). Lever de capture en de tabel mee als onderbouwing.

## Controle achteraf

- Na hun aanpassing toont een nieuwe meting een korte tijd tot de eerste byte.
---
id: netwerkontwerp-casus-huisartsenpraktijk
title: "Netwerkontwerp-casus: een huisartsenpraktijk"
category: netwerken
subcategory: Netwerkontwerp
description: Een uitgewerkte ontwerpcasus voor het netwerk van een huisartsenpraktijk met tien werkplekken, medische apparatuur, telefonie, gastwifi en een koppeling met het zorgnetwerk, inclusief segmentatie, beschikbaarheid en aandachtspunten voor privacy.
kind: concept
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Netwerken, Netwerkontwerp, Segmentatie, Wi-Fi]
tags: [casus, huisartsenpraktijk, zorg, segmentatie, medische-apparatuur, gastwifi, back-upverbinding, nen-7510, ontwerp]
wp: [B1-K2-W2, P2-K1-W1]
status: general
source: NEN 7510 | https://www.nen.nl/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een ontwerp maken dat past bij een kleine zorgorganisatie, met aandacht voor privacy en beschikbaarheid.

## Uitgangssituatie

- 10 werkplekken (balie, spreekkamers, assistenten).
- Medische apparatuur met netwerkaansluiting (ECG, spirometer, koelkastbewaking).
- IP-telefonie en een wachtruimte met gastwifi.
- Het huisartsinformatiesysteem draait in de cloud; daarnaast een beveiligde verbinding met het zorgnetwerk.
- Zonder internet kan de praktijk vrijwel niet werken.

## Ontwerp

| Segment | Inhoud | Toegang |
| --- | --- | --- |
| BEHEER | Switch, access points, firewall | Alleen beheerder |
| WERKPLEK | Pc's en laptops van medewerkers | Internet, cloud-HIS, printers |
| MEDISCH | Medische apparatuur | Alleen naar de bijbehorende werkplekken of server |
| VOIP | Telefoons | Telefoniedienst |
| PRINT | Printers, labelprinters | Vanuit WERKPLEK |
| GAST | Wachtruimte-wifi | Alleen internet, client-isolatie |

**Apparatuur:** een firewall met twee WAN-poorten, een PoE-switch, twee of drie access points, een UPS voor firewall, switch en modem.

**Beschikbaarheid:** glasvezel als hoofdverbinding, 4G/5G als back-up via een ander medium. Failover getest.

## Aandachtspunten

- **Privacy:** wachtruimte en spreekkamers op aparte netwerken; gastwifi nooit in hetzelfde netwerk als medische of werkplekapparatuur.
- **Medische apparatuur:** vaak oud en niet bij te werken; daarom strikt gescheiden.
- **Normen:** sluit aan bij de eisen voor informatiebeveiliging in de zorg (NEN 7510), bijvoorbeeld over logging en toegangsbeheer.
- **Beheer:** vaak extern belegd; leg toegang en verantwoordelijkheden vast.

## Controle achteraf

- Teken het ontwerp, maak een toegangsmatrix tussen de segmenten en test dat een gastapparaat geen werkplek of medisch apparaat kan bereiken.
