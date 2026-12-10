---
id: cisco-asa-syslog-meldingen-lezen
title: Syslogmeldingen van de Cisco ASA lezen: opgebouwde, geweigerde en gesloten verbindingen
category: cisco
subcategory: firewall
description: Veelvoorkomende ASA-berichtnummers herkennen en gebruiken om verbindingsproblemen op te sporen.
kind: troubleshooting
platform: Cisco ASA
difficulty: gemiddeld
tech: [Cisco ASA, Syslog]
tags: [asa, syslog, logging, 302013, 106023, teardown, firewall]
wp: [B1-K2-W1, B1-K2-W2]
status: general
source: Cisco ASA Series Syslog Messages | https://www.cisco.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

De ASA meldt vrijwel elke verbinding. Een melding heeft de vorm `%ASA-niveau-nummer: tekst`. Met het berichtnummer zie je snel of verkeer is toegelaten, geweigerd of afgebroken.

## Logging aanzetten

```cisco change
configure terminal
logging enable
logging timestamp
logging buffer-size 1048576
logging buffered informational
logging host inside 10.1.1.50
logging trap informational
```

Verbindingsmeldingen hebben niveau 6 (informational). Sta je buffer of server lager ingesteld, dan zie je ze niet.

## Belangrijke berichtnummers

| Nummer | Betekenis |
|---|---|
| 302013 / 302014 | TCP-verbinding opgebouwd / gesloten |
| 302015 / 302016 | UDP-verbinding opgebouwd / gesloten |
| 302020 / 302021 | ICMP-verbinding opgebouwd / gesloten |
| 305011 / 305012 | Dynamische NAT-vertaling gemaakt / verwijderd |
| 106023 | Pakket geweigerd door een ACL (`access-group`) |
| 106100 | Treffer op een ACL-regel met `log` |
| 106015 | TCP-pakket zonder bestaande verbinding geweigerd |
| 710003 | Toegang tot de ASA zelf geweigerd |

## Reden van het sluiten

Melding 302014 eindigt met een reden. Die zegt vaak meer dan de opbouwmelding.

| Reden | Waarschijnlijke richting van de oorzaak |
|---|---|
| TCP FINs | Normaal afgesloten |
| SYN Timeout | Geen volledige handshake: server uit, firewall op de host of retourroute fout |
| TCP Reset-I | Reset vanaf de binnenzijde |
| TCP Reset-O | Reset vanaf de buitenzijde |
| Connection timeout | Verbinding te lang stil |

## Zoeken in de buffer

```cisco safe
show logging | include 10.1.1.10
show logging | include 106023
```

Voorbeeld van een geslaagde opbouw:

```text output
%ASA-6-302013: Built outbound TCP connection 4521 for outside:203.0.113.10/443 (203.0.113.10/443) to inside:10.1.1.10/51514 (198.51.100.2/51514)
```

Tussen haakjes staat het adres na of voor NAT-vertaling. Zie je 106023, dan noemt de melding de naam van de ACL die blokkeert.

## Controle achteraf

Herhaal de verbinding en controleer of je nu 302013 ziet, gevolgd door 302014 met de reden TCP FINs. Zie je helemaal niets, controleer dan of het verkeer de ASA wel bereikt, bijvoorbeeld met `capture`.

---
id: cisco-asa-site-to-site-vpn-ikev2
title: Site-to-site VPN op de Cisco ASA met IKEv2 en een crypto map
category: cisco
subcategory: firewall
description: Een IPsec-tunnel met IKEv2 tussen een ASA en een andere VPN-gateway opzetten en controleren.
kind: procedure
platform: Cisco ASA 9.x
difficulty: gevorderd
tech: [Cisco ASA, IPsec, IKEv2]
tags: [asa, vpn, site-to-site, ikev2, crypto map, ipsec, tunnel-group]
wp: [B1-K2-W1, P2-K2-W1]
status: general
source: Cisco ASA VPN CLI Configuration Guide | https://www.cisco.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Je verbindt LAN 10.1.1.0/24 achter de ASA met LAN 10.2.2.0/24 achter een gateway met adres 203.0.113.2. Beide kanten moeten dezelfde algoritmen, sleutel en gespiegelde netwerken gebruiken.

## Netwerken en NAT-uitzondering

```cisco change
object network LAN-LOKAAL
 subnet 10.1.1.0 255.255.255.0
object network LAN-EXTERN
 subnet 10.2.2.0 255.255.255.0
access-list VPN-VERKEER extended permit ip object LAN-LOKAAL object LAN-EXTERN
nat (inside,outside) source static LAN-LOKAAL LAN-LOKAAL destination static LAN-EXTERN LAN-EXTERN no-proxy-arp route-lookup
```

Zonder deze identity NAT vertaalt de ASA het verkeer en past het niet meer bij de ACL.

## IKEv2, IPsec en crypto map

```cisco change
crypto ikev2 policy 10
 encryption aes-256
 integrity sha256
 group 14
 prf sha256
 lifetime seconds 86400
crypto ikev2 enable outside
crypto ipsec ikev2 ipsec-proposal AES256-SHA256
 protocol esp encryption aes-256
 protocol esp integrity sha-256
tunnel-group 203.0.113.2 type ipsec-l2l
tunnel-group 203.0.113.2 ipsec-attributes
 ikev2 remote-authentication pre-shared-key <wachtwoord>
 ikev2 local-authentication pre-shared-key <wachtwoord>
crypto map OUTSIDE-MAP 10 match address VPN-VERKEER
crypto map OUTSIDE-MAP 10 set peer 203.0.113.2
crypto map OUTSIDE-MAP 10 set ikev2 ipsec-proposal AES256-SHA256
crypto map OUTSIDE-MAP interface outside
```

Per interface kan maar een crypto map actief zijn. Bestaat er al een, voeg dan een nieuw volgnummer aan die map toe.

## Testen

De tunnel komt pas op bij passend verkeer. Laat een host verkeer sturen of simuleer het:

```cisco safe
packet-tracer input inside tcp 10.1.1.10 12345 10.2.2.10 443
show crypto ikev2 sa
show crypto ipsec sa peer 203.0.113.2
```

| Waarneming | Controleer |
|---|---|
| Geen IKEv2 SA | Bereikbaarheid, UDP 500/4500, policy en sleutel |
| IKEv2 SA, geen IPsec SA | Proposal en gespiegelde ACL |
| Wel encaps, geen decaps | Retourroute of NAT aan de overkant |

Verkeer uit de tunnel passeert standaard de interface-ACL door `sysopt connection permit-vpn`. Wil je het beperken, gebruik dan een VPN-filter in de group policy.

## Controle achteraf

Controleer dat `show crypto ikev2 sa` de status READY toont, dat de tellers voor encaps en decaps allebei oplopen en dat gewoon internetverkeer nog werkt.

---
id: cisco-asa-transparent-mode
title: Cisco ASA in transparent mode: firewall op Layer 2
category: cisco
subcategory: firewall
description: Werking van een transparante firewall met bridge groups en de situaties waarin je hem inzet.
kind: concept
platform: Cisco ASA 9.x
difficulty: gevorderd
tech: [Cisco ASA, Layer 2]
tags: [asa, transparent mode, bridge group, bvi, layer 2, arp inspection, firewall]
wp: [B1-K1-W2, B1-K2-W1]
status: general
source: Cisco ASA General Operations CLI Configuration Guide | https://www.cisco.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

In routed mode is de ASA een hop in het netwerk. In transparent mode gedraagt hij zich als een brug: aan beide kanten zit hetzelfde subnet, terwijl hij het verkeer wel inspecteert. Je kiest dit als je een firewall wilt tussenvoegen zonder IP-adressen of routering te wijzigen, bijvoorbeeld voor een serversegment.

## Bridge groups

Interfaces worden lid van een bridge group. De bijbehorende Bridge Virtual Interface (BVI) krijgt een IP-adres in hetzelfde subnet, onder meer voor beheer en eigen verkeer van de ASA.

```cisco change
interface BVI1
 ip address 10.1.1.5 255.255.255.0
interface GigabitEthernet0/0
 nameif outside
 security-level 0
 bridge-group 1
 no shutdown
interface GigabitEthernet0/1
 nameif inside
 security-level 100
 bridge-group 1
 no shutdown
```

## Gedrag van verkeer

| Verkeer | Standaard |
|---|---|
| IP van hoge naar lage security level | Toegestaan |
| IP van lage naar hoge security level | ACL nodig |
| ARP | Doorgelaten, eventueel te controleren met ARP inspection |
| Broadcast en multicast, zoals routeringsprotocollen | Vaak een expliciete ACL-regel nodig |
| Niet-IP-verkeer | Te regelen met een EtherType-ACL |

## Beperkingen

Een aantal functies van routed mode werkt niet of beperkt, waaronder dynamische routering door de ASA zelf en het afhandelen van VPN voor doorgaand verkeer. Controleer dit in de configuratiegids van jouw versie.

## Modus wijzigen

> [!WARNING]
> Het omschakelen wist de running-configuratie. Maak eerst een back-up en werk via de console.

```cisco danger
firewall transparent
```

Terug naar routed mode gaat met `no firewall transparent`, met hetzelfde gevolg.

## Controle achteraf

```cisco safe
show firewall
show bridge-group
show mac-address-table
```

Controleer dat de modus klopt, dat MAC-adressen aan de juiste kant geleerd worden en dat hosts aan beide zijden elkaar volgens de regels bereiken.

---
id: cisco-asa-multiple-context-mode
title: Cisco ASA multiple context mode: een firewall opdelen in virtuele firewalls
category: cisco
subcategory: firewall
description: Contexts aanmaken, interfaces en resources toewijzen en rekening houden met de beperkingen.
kind: procedure
platform: Cisco ASA 9.x (modellen en licentie met contextondersteuning)
difficulty: gevorderd
tech: [Cisco ASA, Virtualisatie]
tags: [asa, multiple context, security context, virtuele firewall, resource class, failover]
wp: [B1-K2-W1, P2-K2-W1]
status: general
source: Cisco ASA General Operations CLI Configuration Guide | https://www.cisco.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Met multiple context mode verdeel je een ASA in security contexts. Elke context heeft eigen interfaces, regels, NAT en beheerders. Dit is nuttig voor meerdere klanten of afdelingen op een apparaat, en nodig voor active/active failover.

## Onderdelen

| Onderdeel | Functie |
|---|---|
| System execution space | Maakt contexts en verdeelt interfaces en resources |
| Admin context | Gebruikt voor beheer en netwerktoegang van het systeem |
| Gewone context | Zelfstandige virtuele firewall |

## Modus inschakelen

> [!WARNING]
> Dit herstart de ASA en splitst de configuratie in een systeemconfiguratie en een admin context. Maak eerst een back-up en werk via de console.

```cisco danger
mode multiple
```

## Context en resources aanmaken

Voer dit uit in de system execution space. De interfaces en subinterfaces moeten daar al bestaan en actief zijn.

```cisco change
class BEPERKT
 limit-resource conns 10000
 limit-resource xlates 10000
 limit-resource ssh 2
context klant-a
 allocate-interface GigabitEthernet0/0.10
 allocate-interface GigabitEthernet0/1.10
 config-url disk0:/klant-a.cfg
 member BEPERKT
```

Zonder limieten kan een drukke context de gedeelde capaciteit opgebruiken.

## Werken in een context

```cisco safe
changeto context klant-a
show running-config
changeto system
```

Daarna configureer je binnen de context de nameif, adressen en ACL's. Sla alles op met `write memory all` vanuit de system execution space.

## Beperkingen

- Niet elk model ondersteunt deze modus en het aantal contexts hangt van de licentie af.
- Sommige functies ontbreken of zijn beperkt, zoals RIP, multicast routing en delen van de VPN-functionaliteit. Controleer dit per versie.
- Deel je een interface tussen contexts, dan moet de ASA pakketten kunnen toewijzen. Gebruik unieke MAC-adressen per context (`mac-address auto`).
- CPU, geheugen en doorvoer blijven gedeelde hardware.

## Controle achteraf

```cisco safe
show mode
show context
show resource usage context klant-a
```

Controleer dat de juiste interfaces zijn toegewezen, het configuratiebestand bestaat en verkeer van de ene context geen toegang geeft tot de andere.

---
id: cisco-secure-firewall-access-control-policy
title: Access control policy in Cisco Secure Firewall: regels, prefilter en standaardactie
category: cisco
subcategory: firewall
description: Opbouw en verwerkingsvolgorde van het toegangsbeleid op Cisco Secure Firewall Threat Defense.
kind: reference
platform: Cisco Secure Firewall Threat Defense met Firewall Management Center
difficulty: gemiddeld
tech: [Cisco Secure Firewall, FTD, FMC]
tags: [ftd, fmc, access control policy, prefilter, fastpath, default action, firepower]
wp: [B1-K2-W1, P2-K2-W1]
status: general
source: Cisco Secure Firewall Management Center Device Configuration Guide | https://www.cisco.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

De access control policy bepaalt welk verkeer FTD doorlaat en welke inspectie erop wordt toegepast. Kennis van de volgorde voorkomt dat een regel nooit wordt geraakt.

## Verwerkingsvolgorde

1. Prefilter policy: snelle beslissing op basis van Layer 3- en 4-gegevens en tunnels.
2. Controles vooraf, zoals Security Intelligence (geblokkeerde IP-adressen, domeinen en URL's).
3. Access control-regels, van boven naar beneden.
4. Standaardactie als geen regel past.

## Prefilteracties

| Actie | Gevolg |
|---|---|
| Fastpath | Doorlaten zonder verdere inspectie |
| Block | Direct blokkeren |
| Analyze | Doorgaan naar de access control policy |

## Regelacties

| Actie | Gevolg |
|---|---|
| Allow | Toestaan, met optioneel intrusion- en filebeleid |
| Trust | Toestaan zonder diepe inspectie |
| Monitor | Alleen loggen, verdere regels worden nog bekeken |
| Block / Block with reset | Weigeren, eventueel met reset |
| Interactive Block | Waarschuwingspagina die de gebruiker kan passeren (webverkeer) |

## Standaardactie

Je kiest onder meer: al het verkeer blokkeren, al het verkeer vertrouwen, alleen network discovery of intrusion prevention. Blokkeren is het veiligst, mits alle benodigde stromen een eigen regel hebben.

## Praktische opbouw

- Zet specifieke blokkades boven brede toestaanregels.
- Plaats regels op applicatie of URL onder eenvoudige regels op adres en poort waar dat kan.
- Zet logging aan per regel, anders zie je niets in de events.
- Gebruik Fastpath en Trust spaarzaam, want daar vindt geen intrusion-inspectie plaats.
- Rol wijzigingen uit met **Deploy**. Opslaan alleen is niet genoeg.

## Testen op de FTD

```cisco safe
show access-control-config
packet-tracer input inside tcp 10.1.1.10 12345 203.0.113.10 443
```

De uitvoer van `packet-tracer` laat per fase zien wat er gebeurt en eindigt met allow of drop. Regels op applicatie of URL zijn met een enkel gesimuleerd pakket niet volledig te testen, test die met echt verkeer.

## Controle achteraf

Genereer testverkeer en zoek het op in de connection events. Controleer de naam van de geraakte regel, de actie en of de uitrol zonder fouten is afgerond.

---
id: cisco-secure-firewall-snort3-intrusion-policy
title: Intrusion policies met Snort 3 in Cisco Secure Firewall
category: cisco
subcategory: firewall
description: Een basisbeleid kiezen, regels afstemmen en IPS-gebeurtenissen beoordelen.
kind: procedure
platform: Cisco Secure Firewall Threat Defense 7.x met Firewall Management Center
difficulty: gevorderd
tech: [Cisco Secure Firewall, Snort 3, IPS]
tags: [snort 3, intrusion policy, ips, ftd, fmc, signatures, false positive]
wp: [B1-K2-W1, P2-K2-W2]
status: general
source: Cisco Secure Firewall Management Center Snort 3 Configuration Guide | https://www.cisco.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een intrusion policy bepaalt welke Snort-regels verkeer controleren en wat er bij een treffer gebeurt. Met Snort 3 werk je met regelgroepen en een basisbeleid dat je gericht aanpast.

## Basisbeleid kiezen

| Basisbeleid | Karakter |
|---|---|
| Connectivity Over Security | Weinig regels, minste kans op verstoring |
| Balanced Security and Connectivity | Gebruikelijk startpunt |
| Security Over Connectivity | Strenger, meer kans op valse meldingen |
| Maximum Detection | Zeer streng, vooral voor test en bijzondere omgevingen |

## Stappen

1. Maak een intrusion policy op basis van Balanced Security and Connectivity.
2. Zet de inspectiemodus eerst op Detection, zodat er alleen wordt gemeld.
3. Koppel de policy aan een Allow-regel in de access control policy en zet logging aan.
4. Rol uit met **Deploy**.
5. Beoordeel enkele dagen de events.
6. Pas regels of regelgroepen aan en schakel daarna over naar Prevention.

## Regels afstemmen

Een regel kan onder meer op Alert, Block of Disable staan. Elke regel heeft een kenmerk GID:SID. Zet niet hele groepen uit vanwege een enkele valse melding. Beperk liever met suppression op een bron of doel, of stel een drempel in. Houd ook de regelupdates (LSP) actueel.

## Events beoordelen

Bekijk de events onder Analysis en Intrusions. Let op:

- De melding en het GID:SID.
- Bron, doel en richting.
- Of het pakket echt is geblokkeerd of alleen gemeld.
- De impactvlag: 1 betekent dat het doel volgens network discovery kwetsbaar lijkt en vraagt als eerste aandacht.

Controleer daarna op de server of de aangevallen software er draait en gepatcht is.

## Status op de FTD

```cisco safe
show snort3 status
show snort statistics
```

Let erop dat versleuteld verkeer zonder ontsleuteling maar beperkt inhoudelijk wordt geïnspecteerd.

## Controle achteraf

Controleer dat de uitrol gelukt is, dat Snort 3 draait en dat testverkeer uit een goedgekeurde testopstelling een event geeft. Bevestig dat bedrijfsapplicaties na de overstap naar Prevention blijven werken.

---
id: cisco-secure-endpoint
title: Cisco Secure Endpoint: endpointbescherming en retrospectieve detectie
category: cisco
subcategory: security-producten
description: Werking van de agent en de policies, en het terugzoeken van besmette bestanden.
kind: concept
platform: Cisco Secure Endpoint (Windows, macOS, Linux)
difficulty: gemiddeld
tech: [Cisco Secure Endpoint, EDR]
tags: [secure endpoint, amp for endpoints, edr, malware, retrospectief, sha-256, quarantaine]
wp: [B1-K2-W1, P2-K2-W2]
status: general
source: Cisco Secure Endpoint documentatie | https://www.cisco.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Cisco Secure Endpoint (eerder AMP for Endpoints) beschermt werkplekken en servers en houdt bij wat bestanden en processen doen. Je beheert het via een cloudconsole.

## Werking

De connector berekent de SHA-256-hash van bestanden en vraagt de cloud om een oordeel: schoon, kwaadaardig of onbekend. Lokale engines vullen dit aan voor detectie zonder cloudverbinding. Daarnaast bewaakt de connector netwerkverbindingen en verdacht gedrag.

## Groepen en policies

Computers staan in groepen, en elke groep krijgt een policy.

| Instelling | Waar het om gaat |
|---|---|
| Bestandsmodus | Alleen melden (Audit) of in quarantaine plaatsen |
| Netwerkmodus | Verbindingen melden of blokkeren |
| Exploit prevention en gedragsbescherming | Blokkeren van aanvalstechnieken |
| Exclusions | Mappen of processen niet scannen, bijvoorbeeld databases |

Houd uitsluitingen klein en onderbouwd. Een brede uitsluiting is een blinde vlek.

## Retrospectieve detectie

Een bestand kan eerst onbekend zijn en later kwaadaardig blijken. De cloud wijzigt dan het oordeel, geeft een retrospectieve melding en kan het bestand alsnog in quarantaine plaatsen.

Onderzoek vervolgens met:

- **File Trajectory**: op welke computers het bestand voorkwam en welke het eerst had.
- **Device Trajectory**: wat er op een computer gebeurde, zoals welk proces het bestand maakte of startte.

## Reageren

- Voeg een hash toe aan een Simple Custom Detection-lijst om het bestand te laten oppakken.
- Isoleer een besmette computer, zodat alleen noodzakelijke communicatie overblijft.
- Leg een vals alarm vast met een toestaanlijst, niet door bescherming uit te zetten.

## Uitrol controleren

```powershell
Get-Service -DisplayName "Cisco*"
```

Test eerst op een kleine pilotgroep in Audit-modus. Gebruik voor een detectietest het onschadelijke EICAR-testbestand, nooit echte malware.

## Controle achteraf

Controleer in de console dat de computer in de juiste groep staat, recent contact had en de verwachte policy gebruikt, en dat de testdetectie als event zichtbaar is.

---
id: cisco-secure-network-analytics
title: Cisco Secure Network Analytics: afwijkend netwerkgedrag detecteren met flowdata
category: cisco
subcategory: security-producten
description: Hoe Flow Collectors en de Manager met NetFlow verdacht verkeer zichtbaar maken.
kind: concept
platform: Cisco Secure Network Analytics met Cisco IOS XE-exporters
difficulty: gevorderd
tech: [Secure Network Analytics, NetFlow, Cisco IOS XE]
tags: [stealthwatch, netflow, flow collector, anomaliedetectie, ndr, host groups]
wp: [B1-K2-W1, P2-K2-W2]
status: general
source: Cisco Secure Network Analytics documentatie | https://www.cisco.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Secure Network Analytics (eerder Stealthwatch) analyseert wie met wie praat, wanneer en hoeveel. Zo vind je ook verdacht verkeer binnen het netwerk dat nooit langs de internetfirewall komt.

## Componenten

| Component | Rol |
|---|---|
| Exporter | Router, switch of firewall die flows verstuurt |
| Flow Collector | Ontvangt, ontdubbelt en analyseert flows |
| Manager | Webinterface, rapportages en alarmen |
| Flow Sensor | Maakt flows van gespiegeld verkeer als een apparaat dat niet kan |

## Detectie

Je deelt adressen in host groups, bijvoorbeeld servers, werkplekken en gasten. Het systeem leert normaal gedrag en meldt afwijkingen, zoals scannen, ongewoon veel uitgaande data of verkeer tussen groepen die niet horen te praten. Inhoud van pakketten zie je met gewone NetFlow niet.

## NetFlow exporteren

Voorbeeld voor een Catalyst met IOS XE. De ondersteunde velden verschillen per platform.

```cisco change
flow record SNA-RECORD
 match ipv4 source address
 match ipv4 destination address
 match ipv4 protocol
 match transport source-port
 match transport destination-port
 match interface input
 collect counter bytes long
 collect counter packets long
 collect timestamp absolute first
 collect timestamp absolute last
flow exporter SNA-EXPORT
 destination 10.1.1.60
 source Loopback0
 transport udp 2055
flow monitor SNA-MONITOR
 record SNA-RECORD
 exporter SNA-EXPORT
 cache timeout active 60
interface GigabitEthernet1/0/1
 ip flow monitor SNA-MONITOR input
```

Pas de monitor toe op alle relevante toegangspoorten of VLAN's, anders ontstaan blinde vlekken. Zorg ook voor gelijke tijd met NTP.

## Alarm onderzoeken

1. Bekijk welke host en host group het betreft.
2. Zoek de flows rond het tijdstip op.
3. Stem af of het gedrag verklaarbaar is, zoals een back-up.
4. Neem maatregelen of verfijn de host group.

## Controle achteraf

```cisco safe
show flow exporter statistics
show flow monitor SNA-MONITOR cache
```

Controleer dat pakketten zonder fouten worden verzonden en dat de exporter met recente flows zichtbaar is in de Manager.

---
id: cisco-xdr-overzicht
title: Cisco XDR: beveiligingsmeldingen uit meerdere bronnen correleren
category: cisco
subcategory: security-producten
description: De rol van XDR bij het samenvoegen en onderzoeken van incidenten uit Cisco- en andere tools.
kind: concept
platform: Cisco XDR (clouddienst)
difficulty: gemiddeld
tech: [Cisco XDR, SOC]
tags: [xdr, correlatie, incident, soc, observables, automatisering, securex]
wp: [B1-K2-W1, B1-K3-W1]
status: general
source: Cisco XDR documentatie | https://www.cisco.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een aanval laat sporen na op werkplekken, netwerk, e-mail en identiteit. Losse consoles tonen elk een stukje. Cisco XDR (Extended Detection and Response) voegt die gegevens samen tot incidenten, zodat je het hele verloop ziet.

## Bronnen

Via integraties haalt XDR gegevens op uit onder meer:

| Domein | Voorbeeld |
|---|---|
| Endpoint | Cisco Secure Endpoint of een EDR van een andere leverancier |
| Netwerk | Secure Firewall, Secure Network Analytics |
| DNS en web | Umbrella of Secure Access |
| E-mail | Secure Email |

Welke koppelingen mogelijk zijn hangt af van licentie en versie. Zonder integratie is er niets te correleren.

## Kernbegrippen

- **Observable**: een los kenmerk, zoals een IP-adres, domein of bestandshash.
- **Incident**: samenhangende detecties met betrokken apparaten en gebruikers.
- **Prioriteit**: gebaseerd op het risico van de detectie en de waarde van het getroffen asset.
- **Investigate**: zoeken of een observable elders in de omgeving voorkomt en wat dreigingsinformatie erover zegt.
- **Automation**: workflows die stappen uitvoeren, zoals een ticket maken of een host isoleren.

## Werkwijze bij een incident

1. Open het incident met de hoogste prioriteit en wijs een eigenaar toe.
2. Bekijk tijdlijn en relaties: wat was het beginpunt?
3. Zoek de observables op andere apparaten.
4. Isoleer of blokkeer na afstemming volgens de procedure.
5. Verwijder de oorzaak, herstel en leg bevindingen vast.

Laat automatische acties met grote gevolgen, zoals het isoleren van een server, eerst door een mens goedkeuren.

## Verschil met een SIEM

Een SIEM verzamelt breed logs, bewaart ze lang en ondersteunt rapportage. XDR richt zich op detectie, onderzoek en reactie met gerichte integraties. In veel organisaties bestaan ze naast elkaar.

## Controle achteraf

Controleer dat elke integratie gezond is en recente gegevens levert. Sluit een incident pas als de getroffen systemen schoon zijn, geen nieuwe detecties verschijnen en de documentatie compleet is.

---
id: cisco-secure-access-sse
title: Cisco Secure Access: SSE met ZTNA, secure web gateway en CASB
category: cisco
subcategory: security-producten
description: Hoe de cloudbeveiligingsdienst gebruikers en applicaties veilig verbindt zonder klassieke VPN.
kind: concept
platform: Cisco Secure Access (clouddienst) met Cisco Secure Client
difficulty: gemiddeld
tech: [Cisco Secure Access, SSE, ZTNA]
tags: [sse, ztna, swg, casb, secure access, zero trust, resource connector]
wp: [B1-K1-W2, B1-K2-W1]
status: general
source: Cisco Secure Access documentatie | https://www.cisco.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Security Service Edge (SSE) levert beveiliging vanuit de cloud, dicht bij de gebruiker. Cisco Secure Access regelt daarmee zowel internettoegang als toegang tot interne applicaties vanaf elke locatie.

## Onderdelen

| Onderdeel | Taak |
|---|---|
| ZTNA | Toegang per applicatie op basis van identiteit en apparaatstatus |
| Secure web gateway | Webverkeer controleren en filteren |
| CASB | Gebruik van clouddiensten zichtbaar maken en beperken |
| DNS-beveiliging | Kwaadaardige domeinen blokkeren |
| Firewall as a Service | Regels voor ander uitgaand verkeer |
| VPN as a Service | Voor toepassingen die niet via ZTNA kunnen |

## Verschil met klassieke VPN

Een klassieke VPN geeft vaak toegang tot een heel netwerksegment. Bij ZTNA krijgt een gebruiker alleen de toegewezen applicatie en wordt elke aanvraag aan het beleid getoetst.

## Verbinden

- **Gebruikers**: Cisco Secure Client, of voor sommige webapplicaties toegang via alleen de browser.
- **Private applicaties**: een Resource Connector in het datacenter of de cloud, die zelf een uitgaande verbinding opzet.
- **Vestigingen**: een IPsec-netwerktunnel vanaf router of firewall.

## Inrichten in stappen

1. Koppel de identiteitsprovider voor aanmelding en gebruikers.
2. Definieer private resources met adres, protocol en poort.
3. Plaats een Resource Connector die de applicatie kan bereiken.
4. Maak postureprofielen, zoals een eis voor schijfversleuteling.
5. Maak toegangsregels per groep en test met een pilot.

## Aandachtspunten

- Controleer DNS: de connector moet interne namen kunnen oplossen.
- Ontsleuteling van webverkeer vraagt een vertrouwd certificaat op de clients en een privacyafweging.
- Zet uitzonderingen voor applicaties die ontsleuteling niet verdragen gericht en gedocumenteerd.
- Faseer de oude VPN pas uit als alle benodigde applicaties getest zijn.

## Controle achteraf

Meld je aan als testgebruiker en controleer dat de toegestane applicatie werkt, een niet toegewezen applicatie wordt geweigerd en beide pogingen met gebruiker en regel in de activiteitenlogboeken staan.
