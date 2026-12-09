---
id: diagnosepad-videovergadering-slechte-kwaliteit
title: Diagnosepad: haperend beeld en geluid in videovergaderingen
category: netwerken
subcategory: Spraak en video
description: Een stappenplan om slechte kwaliteit in Teams-, Zoom- of andere videovergaderingen te herleiden tot wifi, de lokale verbinding, VPN, firewall of internet, met de netwerkwaarden die ertoe doen.
kind: troubleshooting
platform: Windows en algemeen
difficulty: gemiddeld
tech: [Netwerken, Video, VoIP, QoS]
tags: [videovergadering, teams, zoom, jitter, pakketverlies, latency, udp, split-tunnel, diagnosepad]
wp: [B1-K1-W1, B1-K2-W1]
status: general
source: Microsoft Learn | https://learn.microsoft.com/microsoftteams/prepare-network | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Bij klachten over haperende vergaderingen bepalen waar de kwaliteit verloren gaat.

## Welke waarden ertoe doen

| Meting | Goed (richtwaarde) |
| --- | --- |
| Vertraging (enkele richting) | Onder 100 ms |
| Jitter | Onder 30 ms |
| Pakketverlies | Onder 1 % |

Bandbreedte is zelden het probleem: een videogesprek vraagt een paar Mbit/s.

## Stap 1: afbakenen

- Eén gebruiker of iedereen? Thuis of op kantoor? Via wifi of kabel? Met of zonder VPN?
- Gebruik de kwaliteitsgegevens van het platform zelf (gespreksanalyse of statistieken tijdens het gesprek); die tonen vaak per gesprek jitter en verlies.

## Stap 2: wifi uitsluiten

Test bekabeld. Verdwijnt het probleem, onderzoek dan de wifi (zie het diagnosepad voor wifi).

## Stap 3: VPN

Verkeer van vergaderdiensten door een volledige VPN-tunnel geeft extra vertraging en belast de VPN-gateway. Veel organisaties sturen dit verkeer daarom buiten de tunnel om (split tunnel voor de vergaderdienst), volgens de richtlijnen van de leverancier.

## Stap 4: UDP en firewall

Vergaderdiensten gebruiken bij voorkeur **UDP**. Wordt UDP geblokkeerd, dan valt de dienst terug op TCP of een relay, met slechtere kwaliteit. Controleer of de door de leverancier opgegeven UDP-poorten naar buiten zijn toegestaan en niet door een proxy of inspectie gaan.

## Stap 5: lokale verbinding

Meet tijdens de klacht met een langdurige ping naar een externe server en kijk naar uitschieters. Bij uitschieters op drukke momenten: wachtrijen op de internetlijn; overweeg QoS of meer capaciteit.

## Controle achteraf

- De kwaliteitsgegevens van het platform tonen na de maatregel lagere jitter en minder verlies voor dezelfde gebruiker.
---
id: diagnosepad-dagelijkse-uitval-vast-tijdstip
title: Diagnosepad: het netwerk valt elke dag rond hetzelfde tijdstip weg
category: netwerken
subcategory: Troubleshooting
description: Een stappenplan voor storingen die steeds op hetzelfde tijdstip optreden, met de gebruikelijke verdachten zoals back-ups, geplande taken, DHCP-leases, herverbinding van de provider en apparatuur die op een schema herstart.
kind: troubleshooting
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Netwerken, Troubleshooting, Monitoring]
tags: [terugkerende-storing, vast-tijdstip, back-up, geplande-taak, dhcp-lease, pppoe-reconnect, logboeken, correlatie, diagnosepad]
wp: [B1-K1-W1, B1-K2-W1]
status: general
source: IETF RFC 5424 | https://datatracker.ietf.org/doc/html/rfc5424 | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een storing met een vast patroon koppelen aan de gebeurtenis die hem veroorzaakt.

## Stap 1: het patroon vastleggen

- Exacte tijden en duur van de storingen, minstens een week lang.
- Elke dag, alleen werkdagen, of na een bepaald aantal uren (bijvoorbeeld elke 24 uur na een herstart)?

Een vast klokpatroon wijst op een schema; een vast interval wijst op een timer (lease, sessie, geheugenlek).

## Stap 2: verdachten

| Verdachte | Hoe controleren |
| --- | --- |
| Back-up die de lijn of opslag vult | Back-upschema, verkeersgrafiek van de uplink |
| Geplande taken op servers of firewall (updates, herstart, scans) | Taakplanner, onderhoudsinstellingen |
| Provider verbreekt de PPPoE-sessie elke 24 uur | WAN-log van de router |
| DHCP-leasetijd die verloopt zonder verlenging | DHCP-log, leasetijden |
| Apparaat met een geplande herstart | Configuratie van switches en access points |
| Externe oorzaak (bijvoorbeeld een machine die aangaat) | Navraag ter plaatse, storing in stroom |

## Stap 3: correleren

Leg logboeken van firewall, switches, servers en monitoring naast elkaar rond het tijdstip. Zorg dat alle apparaten dezelfde tijd hebben (NTP), anders lukt dat niet.

## Stap 4: testen

Verplaats de verdachte taak naar een ander tijdstip. Verschuift de storing mee, dan is de oorzaak gevonden.

## Controle achteraf

- Volg na de maatregel een week lang dezelfde tijdstippen; de storing komt niet meer terug.
---
id: diagnosepad-nieuwe-switch-uplink-werkt-niet
title: Diagnosepad: nieuwe switch geplaatst, maar de uplink werkt niet
category: netwerken
subcategory: Troubleshooting
description: Een stappenplan voor een nieuwe of vervangen switch waarvan de uplink niet opkomt of waarachter apparaten geen verbinding krijgen, met controles op fysieke link, trunkinstellingen, native VLAN, toegestane VLAN's, LACP en Spanning Tree.
kind: troubleshooting
platform: Cisco IOS en andere switches
difficulty: gemiddeld
tech: [Netwerken, Switching, VLAN, LACP]
tags: [nieuwe-switch, uplink, trunk, native-vlan-mismatch, allowed-vlan, lacp, spanning-tree, err-disabled, diagnosepad]
wp: [B1-K1-W3, B1-K2-W1]
status: general
source: IEEE 802.1Q | https://standards.ieee.org/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een nieuwe switch snel en zonder giswerk aan het netwerk koppelen.

## Stap 1: fysieke link

```text
show interfaces GigabitEthernet1/0/48 status
show interfaces transceiver
```

- `notconnect`: kabel, module of de andere kant. Controleer of beide kanten dezelfde soort module en glasvezel gebruiken (SR met SR, LR met LR).
- Snelheidsverschil: een 10G-module in een 1G-poort, of andersom.

## Stap 2: err-disabled?

```text
show interfaces status err-disabled
```

Oorzaken zijn onder andere BPDU Guard (de uplink kwam binnen op een access-poort met BPDU Guard) of een LACP-fout.

## Stap 3: trunkinstellingen beide kanten

```text
show interfaces trunk
```

| Controle | Probleem bij afwijking |
| --- | --- |
| Beide kanten trunk | Eén kant access: alleen één VLAN werkt |
| Native VLAN gelijk | Melding *native VLAN mismatch*, verkeer in het verkeerde VLAN |
| Toegestane VLAN's | VLAN ontbreekt: apparaten in dat VLAN geen verbinding |
| VLAN bestaat op de nieuwe switch | VLAN niet aangemaakt: verkeer wordt niet doorgestuurd |

## Stap 4: LACP

```text
show etherchannel summary
```

Poorten met `(s)` of `(I)` doen niet mee in de bundel. Controleer dat beide kanten LACP gebruiken (`mode active`) met gelijke instellingen.

## Stap 5: Spanning Tree

```text
show spanning-tree vlan 20
```

Staat de uplink op *blocking*, dan is er een andere route of een lus. Controleer ook of de nieuwe switch niet onbedoeld root bridge is geworden (lage prioriteit of een laag MAC-adres).

## Controle achteraf

- De uplink is up, alle benodigde VLAN's staan op de trunk, en een apparaat in elk VLAN krijgt een adres en bereikt de gateway.
---
id: diagnosepad-wifi-8021x-inloggen-mislukt
title: Diagnosepad: inloggen op WPA2/WPA3-Enterprise-wifi mislukt
category: netwerken
subcategory: Draadloze beveiliging
description: Een stappenplan voor gebruikers of apparaten die niet kunnen verbinden met een 802.1X-wifi-netwerk, met controles op certificaten, RADIUS-logs, NPS-beleid, accountstatus en clientinstellingen.
kind: troubleshooting
platform: Windows, NPS, RADIUS
difficulty: gevorderd
tech: [Netwerken, Wi-Fi, 802.1X, RADIUS]
tags: [8021x, wpa2-enterprise, radius, nps, peap, eap-tls, certificaat, event-6273, diagnosepad]
wp: [B1-K1-W1, B1-K2-W1]
status: general
source: Microsoft Learn | https://learn.microsoft.com/windows-server/networking/technologies/nps/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Vinden waarom een gebruiker of apparaat wordt geweigerd op een bedrijfswifi met eigen inlog.

## Stap 1: één of iedereen?

- **Iedereen:** waarschijnlijk serverkant: RADIUS-server onbereikbaar, servercertificaat verlopen, gedeeld geheim tussen controller en RADIUS gewijzigd.
- **Eén gebruiker of apparaat:** account, apparaatcertificaat of clientinstellingen.

## Stap 2: RADIUS-log lezen

Op een Windows NPS-server staan de beslissingen in Logboeken, Beveiliging:

| Gebeurtenis | Betekenis |
| --- | --- |
| 6272 | Toegang verleend |
| 6273 | Toegang geweigerd, met een redencode en het netwerkbeleid dat is toegepast |

De redencode en de naam van het beleid in 6273 vertellen meestal direct de oorzaak (verkeerd wachtwoord, account niet in de juiste groep, geen overeenkomend beleid, certificaatprobleem).

Geen enkele gebeurtenis? Dan komt het verzoek niet bij de server: controleer of de controller of het access point als RADIUS-client is toegevoegd met het juiste gedeelde geheim, en of UDP 1812/1813 open is.

## Stap 3: certificaten

- **PEAP:** de client moet het servercertificaat van de RADIUS-server vertrouwen. Na vervanging van dat certificaat werken clients met een vastgezette verwachting soms niet meer.
- **EAP-TLS:** de client heeft een geldig, niet-verlopen apparaat- of gebruikerscertificaat nodig, uitgegeven door een vertrouwde CA.

## Stap 4: client

```powershell
netsh wlan show profiles name="Bedrijf" key=clear
netsh wlan show wlanreport
```

Controleer of het profiel (bij beheerde apparaten via groepsbeleid of Intune) de juiste EAP-methode en vertrouwde CA bevat.

## Controle achteraf

- De client verbindt, en op de RADIUS-server staat een gebeurtenis 6272 voor de gebruiker of het apparaat.
---
id: diagnosepad-af-en-toe-pakketverlies
title: Diagnosepad: af en toe pakketverlies in het netwerk
category: netwerken
subcategory: Troubleshooting
description: Een stappenplan om onregelmatig pakketverlies te lokaliseren door segment voor segment te meten, interfacetellers te vergelijken en onderscheid te maken tussen fysieke fouten, overbelasting en wifi.
kind: troubleshooting
platform: Platformonafhankelijk
difficulty: gevorderd
tech: [Netwerken, Troubleshooting, Prestaties]
tags: [pakketverlies, intermitterend, crc-fouten, output-drops, microbursts, mtr, interfacetellers, segmenteren, diagnosepad]
wp: [B1-K1-W1, B1-K2-W1]
status: general
source: IETF RFC 2680 | https://datatracker.ietf.org/doc/html/rfc2680 | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een moeilijk reproduceerbaar probleem systematisch terugbrengen tot één link of apparaat.

## Stap 1: meten over tijd

Laat een meting langdurig lopen, met tijdstempels:

```bash
mtr -rwzc 600 10.20.0.10
```

Of op Windows een ping met tijdstempel:

```powershell
ping -t 10.20.0.10 | ForEach-Object { "{0} {1}" -f (Get-Date -Format HH:mm:ss), $_ }
```

## Stap 2: segmenteren

Meet tegelijk vanaf hetzelfde punt naar steeds verdere doelen: eigen switch, distributie, kern, server, internet. Het eerste doel waar verlies optreedt, geeft aan in welk segment het zit.

Let op: verlies op één tussenliggende hop in `mtr` dat niet doorloopt naar de eindbestemming, is meestal een router die ICMP-antwoorden beperkt, geen echt verlies.

## Stap 3: interfacetellers

```text
show interfaces GigabitEthernet1/0/48 | include errors|drops|CRC
show interfaces counters errors
```

| Teller loopt op | Richting |
| --- | --- |
| CRC/input errors | Fysiek: kabel, module, connector, storing |
| Output drops | Overbelasting of microbursts; buffers vol |
| Input drops | Apparaat verwerkt het niet (CPU, buffer) |

Wis de tellers (`clear counters`) en kijk na een tijd opnieuw, zodat je alleen nieuwe fouten ziet.

## Stap 4: wifi apart

Op wifi is wat verlies en herhaling normaal. Meet daarom altijd ook bekabeld, om te bepalen of het probleem in de wifi of het vaste netwerk zit.

## Controle achteraf

- Na de maatregel toont dezelfde langdurige meting geen verlies, en de betrokken fouttellers lopen niet meer op.
---
id: diagnosepad-link-flapping-poort
title: Diagnosepad: een switchpoort gaat steeds op en neer (link flapping)
category: netwerken
subcategory: Troubleshooting
description: Een stappenplan voor een poort die herhaaldelijk up en down gaat, met de oorzaken in kabel en module, energiebeheer, auto-negotiation, PoE en het aangesloten apparaat, en de bescherming tegen flappen.
kind: troubleshooting
platform: Cisco IOS en andere switches
difficulty: gemiddeld
tech: [Netwerken, Switching, Fysieke laag]
tags: [link-flapping, updown, link-flap-errdisable, kabel, energy-efficient-ethernet, poe, autonegotiation, logboek, diagnosepad]
wp: [B1-K1-W1, B1-K2-W1]
status: general
source: IEEE 802.3 | https://standards.ieee.org/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

De oorzaak vinden van een poort die steeds wegvalt, waardoor het aangesloten apparaat steeds de verbinding verliest.

## Herkennen

```text
show logging | include GigabitEthernet1/0/12
```

Meldingen als `changed state to down` en `changed state to up`, soms met tussenpozen van seconden. Sommige switches zetten de poort na te veel wisselingen in `err-disabled (link-flap)`.

## Mogelijke oorzaken

| Oorzaak | Aanwijzing | Controle |
| --- | --- | --- |
| Kabel of wandcontactdoos | CRC-fouten, alleen deze poort | Andere kabel, kabeltest |
| Module of glasvezel | Optische waarden op de grens | `show interfaces transceiver detail` |
| Energiebeheer van de netwerkkaart | Wegvallen bij inactiviteit | Energiebeheer en EEE uitzetten |
| Auto-negotiation-probleem | Snelheid of duplex wisselt | Beide kanten op auto, of beide vast |
| PoE-apparaat dat herstart | Poort gaat down als het apparaat herstart | `show power inline`, logs van het apparaat |
| Apparaat zelf (driver, slaapstand) | Alleen met één bepaald apparaat | Ander apparaat op dezelfde poort testen |

## Aanpak

1. Wissel eerst het eenvoudigste: patchkabel, daarna een andere switchpoort.
2. Verplaatst het probleem mee met het apparaat, dan ligt het aan het apparaat. Blijft het bij de wandcontactdoos, dan aan de vaste bekabeling.
3. Herstel een err-disabled poort pas na het oplossen van de oorzaak:

```text
interface GigabitEthernet1/0/12
 shutdown
 no shutdown
```

## Controle achteraf

- Het logboek toont een paar dagen lang geen up/down-meldingen meer voor de poort.
